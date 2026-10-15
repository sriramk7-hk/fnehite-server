const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');
const state = load('src/logic/payment-state.ts');
class AppError extends Error { constructor(message, statusCode) { super(message); this.statusCode = statusCode; } }

function service({ payments = [], orders, group = null, operationExists = false } = {}) {
    const purchases = orders || [{ _id: 'order', investorId: 'investor', orderType: 'LUMPSUM', totalAmount: 100,
        status: 'pending', isConsentUpdated: true }];
    const calls = { charges: 0, writes: 0 };
    const models = {
        find: () => ({ sort: async () => payments }), findById: async id => payments.find(p => p._id === id),
        findOneAndUpdate: async (filter, update) => {
            if (!update.$set?.status) return null; // Verification leases are not claimed by this fixture.
            const payment = payments.find(p => p._id === filter._id && p.status === filter.status);
            if (!payment) return null;
            Object.assign(payment, update.$set); return payment;
        },
        create: async input => { calls.writes++; const record = { ...input, _id: 'new' }; payments.unshift(record); return record; },
        updateOne: async () => { calls.writes++; },
    };
    const api = load('src/logic/payment-lifecycle.ts', {
        '../models/transactionmasters/ordermaster': {}, '../models/checkout-group': { findById: async () => group },
        './purchase-effects': { applyPurchaseSnapshot: async () => {} }, './payment-events': { applyPlanSnapshot: async () => {} },
        '../models/transactionmasters/paymentsmaster': models,
        '../models/payment-operation': { create: async () => { if (operationExists) throw { code: 11000 }; }, updateOne: async () => {} },
        '../models/transactionmasters/transactionmaster': { findOne: async () => null,
            find: async () => purchases.map(o => ({ _id: 'tx', orderId: o._id, mfPurchaseReferenceId: 'fp', mfPurchaseOldReferenceId: 7 })), updateMany: async () => {} },
        '../logic/payment-orders': { loadPaymentOrders: async () => purchases },
        './payment-state': state,
        '../utils/axios': { FintechPrimitivesServiceClient: { post: async () => { calls.charges++; return { data: { id: 9, token_url: 'https://gateway.test' } }; } } },
        '../utils/error-handler': { AppError },
        './execution-investor': { resolveExecutionInvestor: async () => ({ executionInvestorId: 'investor' }) },
        '../models/investormasters/investmentaccountmaster': { getInvestmentAccountByInvestorProfile: async () => ({ folioDefaults: { payoutBankAccount: 'bank' } }) },
        '../models/investormasters/bankaccountmaster': { getBankAccountByMasterId: async () => ({ _id: 'bank', oldBankAccountMasterId: 1, investorProfileId: 'investor' }) },
        '../constants/fintech-primitives': { ENDPOINTS: { CREATE_PAYMENT: '/payment' }, POST_BACK_URLS: { PURCHASE_SUCCESS: 'https://return.test' } },
        '../utils/purchases/mfpurchases': { updateMFOrder: async () => {} }, '../utils/logger': { logger: { warn() {} } },
    });
    return { api, calls, purchases };
}

test('one-time collection distinguishes transfer to AMC from initial local creation', () => {
    for (const status of ['success', 'approved', 'initiated']) assert.equal(state.collectionOutcome(status, 'UPI'), 'received');
    assert.equal(state.collectionOutcome('initiated', 'MANDATE'), 'pending');
    for (const status of ['creating', 'unknown', 'unexpected']) assert.equal(state.collectionOutcome(status, 'UPI'), 'unresolved');
    for (const status of ['failed', 'rejected']) assert.equal(state.collectionOutcome(status), 'failed');
    assert.equal(state.collectionOutcome(undefined), 'not_started');
});
test('collection never implies completed purchase or batch', () => {
    assert.equal(state.purchaseOutcome(['submitted', 'successful']), 'processing');
    assert.equal(state.purchaseOutcome(['failed', 'successful']), 'partial');
    assert.equal(state.purchaseOutcome(['successful', 'successful']), 'completed');
    assert.equal(state.purchaseOutcome([]), 'unresolved');
});
test('rounding conserves every paise and is deterministic', () => {
    assert.deepEqual(state.allocatePaise(100.01, [50, 50]), [50.01, 50]);
    for (let i = 1; i < 500; i++) {
        const result = state.allocatePaise(100 + i / 100, [33.33, 33.33, 33.34]);
        assert.equal(result.reduce((sum, amount) => sum + Math.round(amount * 100), 0), 10000 + i);
    }
    for (const [amount, weights] of [[0, [100]], [1.001, [100]], [100, [40, 40]], [100, [-1, 101]]]) {
        assert.throws(() => state.allocatePaise(amount, weights));
    }
});
test('closing browser resumes the same pending payment without another charge', async () => {
    const { api, calls } = service({ payments: [{ _id: 'attempt', status: 'pending', paymentMethod: 'UPI', tokenUrl: 'https://existing.test' }] });
    const result = await api.createOrResumePayment('order', 'UPI');
    assert.equal(result.tokenUrl, 'https://existing.test'); assert.equal(calls.charges, 0);
});
test('uncertain provider outcome blocks a new payment', async () => {
    const { api, calls } = service({ payments: [{ _id: 'attempt', status: 'unknown', paymentMethod: 'UPI' }] });
    const result = await api.createOrResumePayment('order', 'UPI');
    assert.equal(result.collectionOutcome, 'unresolved'); assert.equal(result.tokenUrl, undefined); assert.equal(calls.charges, 0);
});
test('late success on an older attempt takes priority and cannot be repaid', async () => {
    const { api, calls } = service({ payments: [{ _id: 'newer', status: 'pending' }, { _id: 'older', status: 'success' }] });
    const result = await api.createOrResumePayment('order', 'UPI');
    assert.equal(result.attemptId, 'older'); assert.equal(result.collectionOutcome, 'received');
    assert.equal(result.isOrderComplete, false); assert.equal(calls.charges, 0);
});
test('status reads never fail an intermediate order', async () => {
    const { api, calls, purchases } = service({ payments: [{ _id: 'attempt', status: 'submitted' }] });
    const result = await api.paymentSnapshot('order');
    assert.equal(result.isPaymentPending, true); assert.equal(calls.writes, 0); assert.equal(purchases[0].status, 'pending');
});
test('unreviewed partial selection blocks payment and consent', async () => {
    const { api } = service({ group: { state: 'review', items: [{ orderId: 'order' }] } });
    const result = await api.paymentSnapshot('group');
    assert.ok(result.allowedActions.includes('accept_selection'));
    assert.ok(!result.allowedActions.includes('pay')); assert.ok(!result.allowedActions.includes('consent'));
    await assert.rejects(api.createOrResumePayment('group', 'UPI'), { statusCode: 409 });
});
test('a concurrent payment creation is rejected before provider submission', async () => {
    const { api, calls } = service({ operationExists: true });
    await assert.rejects(api.createOrResumePayment('order', 'UPI'), { statusCode: 409 });
    assert.equal(calls.charges, 0);
});
test('rejected or refunded collection is not blindly retryable', async () => {
    const { api } = service({ payments: [{ _id: 'attempt', status: 'failed', refundStatus: 'PENDING', paidAt: new Date() }] });
    assert.ok(!(await api.paymentSnapshot('order')).allowedActions.includes('retry'));
});
test('mandate-backed installments never open the one-time payment gateway', async () => {
    const { api } = service({ orders: [{ _id: 'sip', investorId: 'investor', orderType: 'SIP', totalAmount: 100,
        transactionPlanStatus: 'review_completed', isConsentUpdated: false }] });
    const result = await api.paymentSnapshot('sip');
    assert.ok(result.allowedActions.includes('consent')); assert.ok(!result.allowedActions.includes('pay'));
});

for (const status of ['FAILED', 'REJECTED']) {
    test(status + ' collection snapshots reach the screen without creating a charge', async () => {
        const payment = { _id: 'attempt', paymentMasterId: 7, status: 'pending', paymentMethod: 'UPI', tokenUrl: 'https://existing.test' };
        const { api, calls } = service({ payments: [payment] });
        await api.applyPaymentSnapshot(payment, { id: 7, status, failed_reason: 'Bank declined payment', failure_code: 'bank_declined', debit_confirmed_at: null });
        const snapshot = await api.paymentSnapshot('order');
        assert.equal(snapshot.isPaymentFailed, true); assert.equal(snapshot.isOrderComplete, false);
        assert.equal(snapshot.errorReason, 'Bank declined payment'); assert.equal(payment.errorCode, 'bank_declined');
        assert.equal(payment.paidAt, null); assert.equal(calls.charges, 0);
        assert.ok(!snapshot.allowedActions.includes('resume'));
    });
}
test('SIP setup outcome follows plan failures, cancellation, and activation', async () => {
    for (const [states, expected] of [
        [['failed'], 'failed'], [['cancelled'], 'failed'], [['active', 'failed'], 'partial'],
        [['submitted', 'failed'], 'partial'], [['active', 'completed'], 'completed'], [['submitted'], 'processing'],
    ]) {
        const { api } = service({ orders: states.map((transactionPlanStatus, index) => ({
            _id: String(index), investorId: 'investor', orderType: 'SIP', totalAmount: 100,
            status: 'pending', transactionPlanStatus, isConsentUpdated: true,
        })) });
        const snapshot = await api.paymentSnapshot('sip');
        assert.equal(snapshot.purchaseStatus, expected);
        assert.equal(snapshot.collectionOutcome, 'not_started');
        assert.equal(snapshot.isOrderComplete, expected === 'completed');
        assert.ok(!snapshot.allowedActions.includes('pay'));
    }
});
test('a mixed failed SIP selection cannot request consent for all children', async () => {
    const { api } = service({ orders: ['review_completed', 'failed'].map((transactionPlanStatus, index) => ({
        _id: String(index), investorId: 'investor', orderType: 'SIP', totalAmount: 100,
        status: 'pending', transactionPlanStatus, isConsentUpdated: false,
    })) });
    assert.ok(!(await api.paymentSnapshot('sip')).allowedActions.includes('consent'));
});
test('failed purchases cannot resume a pending payment', async () => {
    const { api } = service({ orders: [{ _id: 'order', investorId: 'investor', orderType: 'LUMPSUM', status: 'failed', totalAmount: 100 }],
        payments: [{ _id: 'attempt', status: 'pending', tokenUrl: 'https://existing.test' }] });
    const snapshot = await api.paymentSnapshot('order');
    assert.ok(!snapshot.allowedActions.includes('resume')); assert.ok(!snapshot.allowedActions.includes('pay'));
});

test('cart and premade snapshots retain individual failures without allowing a second charge', async () => {
    for (const groupId of ['CART-ORD-group', 'BUNDLE-ORD-group']) {
        for (const statuses of [['failed', 'successful'], ['failed', 'cancelled']]) {
            const orders = statuses.map((status, index) => ({ _id: 'order-' + index, investorId: 'investor',
                orderType: 'LUMPSUM', totalAmount: 100, status, isConsentUpdated: true,
                errorCode: status === 'failed' ? 'payment_failure' : null }));
            const { api, calls } = service({ orders, group: { state: 'accepted', acceptedAt: new Date(), items: orders.map(o => ({ orderId: o._id })) },
                payments: [{ _id: 'attempt', status: 'success' }] });
            const snapshot = await api.paymentSnapshot(groupId);
            assert.equal(snapshot.purchaseStatus, statuses.includes('successful') ? 'partial' : 'failed');
            assert.deepEqual(snapshot.items.map(item => item.status), statuses);
            assert.equal(snapshot.items[0].errorCode, 'payment_failure');
            assert.equal(snapshot.collectionOutcome, 'received'); assert.equal(snapshot.isOrderComplete, false);
            for (const action of ['pay', 'resume', 'retry']) assert.ok(!snapshot.allowedActions.includes(action));
            assert.equal(calls.charges, 0);
        }
    }
});
