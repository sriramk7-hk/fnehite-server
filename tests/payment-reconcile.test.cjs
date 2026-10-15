const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');
const state = load('src/logic/payment-state.ts');

function worker({ localStatus = 'success', verifiedStatus = 'failed', method = 'UPI', failLookupOnce = false, failApplyOnce = false } = {}) {
    const calls = { confirmed: [], applied: [], warnings: [], scheduled: 0 };
    const transactions = ['first', 'second'].map(id => ({ _id: id, orderId: id, mfPurchaseReferenceId: id }));
    const payment = { _id: 'payment', paymentMasterId: 7, status: localStatus, paymentMethod: method };
    const emptyQuery = () => ({ sort: () => emptyQuery(), limit: async () => [] });
    const api = load('src/worker/payment-reconcile.ts', {
        '../logic/batch-checkout': {}, '../logic/investors': {}, '../logic/mutualfunds': {},
        '../logic/payment-events': { processPaymentEvents: async () => {}, applyPlanSnapshot: async () => {} },
        '../logic/payment-lifecycle': { reconcilePayment: async () => ({ ...payment, status: verifiedStatus }) },
        '../logic/payment-state': state,
        '../logic/payment-retry': {}, '../logic/provider-recovery': { recoverUncertainInvestments: async () => {} },
        '../logic/purchase-effects': { applyPurchaseSnapshot: async data => {
            if (data.id === 'first' && failApplyOnce) { failApplyOnce = false; throw new Error('write unavailable'); }
            calls.applied.push(data.id);
        } },
        '../logic/purchase-plan': {}, '../models/checkout-group': { find: emptyQuery },
        '../models/payment-operation': { find: emptyQuery },
        '../models/transactionmasters/mandatemaster': { find: emptyQuery },
        '../models/transactionmasters/ordermaster': { find: emptyQuery, findById: async () => ({ isConsentUpdated: true }) },
        '../models/transactionmasters/paymentsmaster': {
            find: () => ({ sort: () => ({ limit: async () => [payment] }) }),
            updateOne: async () => { calls.scheduled++; },
        },
        '../models/transactionmasters/transactionmaster': { find: async () => transactions },
        '../utils/axios': { FintechPrimitivesServiceClient: { get: async url => {
            if (url === '/v2/mf_purchase_plans/plan') return { data: { id: 'plan', state: 'active', auto_generate_installments: true } };
            if (url === '/v2/mf_purchases') return { data: transactions.map(tx => ({ id: tx._id, state: 'failed' })) };
            const id = url.split('/').at(-1);
            if (id === 'first' && failLookupOnce) { failLookupOnce = false; throw new Error('provider unavailable'); }
            return { data: { id, state: 'pending' } };
        } } },
        '../utils/logger': { logger: { warn: (message, detail) => calls.warnings.push({ message, detail }) } },
        '../utils/purchases/mfpurchases': { updateMFOrder: async data => { calls.confirmed.push(data.id); } },
    });
    return { ...api, calls };
}

test('reconciliation never confirms purchases using success superseded by provider failure', async () => {
    for (const verifiedStatus of ['failed', 'rejected', 'pending']) {
        const f = worker({ localStatus: 'success', verifiedStatus });
        await f.reconcileOutstandingPayments();
        assert.deepEqual(f.calls.confirmed, []);
        assert.deepEqual(f.calls.applied, ['first', 'second']);
    }
});
test('newly verified collection confirms purchases without waiting for another worker run', async () => {
    const f = worker({ localStatus: 'pending', verifiedStatus: 'success' });
    await f.reconcileOutstandingPayments();
    assert.deepEqual(f.calls.confirmed, ['first', 'second']);
});
test('initiated mandate collection is not mistaken for collected one-time payment', async () => {
    const f = worker({ localStatus: 'initiated', verifiedStatus: 'initiated', method: 'MANDATE' });
    await f.reconcileOutstandingPayments(); assert.deepEqual(f.calls.confirmed, []);
});
for (const failure of ['failLookupOnce', 'failApplyOnce']) {
    test(failure + ' does not block remaining cart/portfolio funds and recovers next run', async () => {
        const f = worker({ [failure]: true });
        await f.reconcileOutstandingPayments();
        assert.deepEqual(f.calls.applied, ['second']); assert.equal(f.calls.scheduled, 1);
        assert.equal(f.calls.warnings[0].detail.transactionId, 'first');
        await f.reconcileOutstandingPayments();
        assert.deepEqual(f.calls.applied, ['second', 'first', 'second']);
    });
}
test('an unavailable SIP installment cannot block later installment failure updates', async () => {
    const f = worker({ failApplyOnce: true });
    await f.synchronizeSIP('plan'); assert.deepEqual(f.calls.applied, ['second']);
    assert.equal(f.calls.warnings[0].detail.purchaseId, 'first');
    await f.synchronizeSIP('plan'); assert.deepEqual(f.calls.applied, ['second', 'first', 'second']);
});
