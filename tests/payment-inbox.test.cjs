const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');

test('webhook acknowledgement follows persistence; failed application remains retryable', async () => {
    let stored, acknowledged = false, providerCalls = 0, applied = 0;
    const api = load('src/logic/payment-events.ts', {
        './provider-recovery': {},
        '../models/payment-event': {
            create: async row => { assert.equal(acknowledged, false); stored = { ...row, state: 'pending', attempts: 0 }; },
            findOneAndUpdate: async () => {
                if (!stored || stored.state !== 'pending' || stored.nextAttemptAt > new Date()) return null;
                stored.state = 'processing'; stored.attempts++; return { ...stored };
            },
            updateOne: async (filter, update) => Object.assign(stored, update.$set),
        },
        '../models/transactionmasters/paymentsmaster': { findOne: async () => ({ _id: 'payment', paymentMasterId: 7 }) },
        '../models/transactionmasters/ordermaster': {}, '../models/transactionmasters/mandatemaster': {},
        '../utils/axios': { FintechPrimitivesServiceClient: { get: async () => {
            providerCalls++; if (providerCalls === 1) throw new Error('network unavailable');
            return { data: { id: 7, status: 'SUCCESS' } };
        } } },
        './payment-lifecycle': { applyPaymentSnapshot: async () => { applied++; return { _id: 'payment' }; } },
        './purchase-effects': {}, '../utils/error-handler': { AppError: Error }, '../utils/logger': { logger: { error() {}, warn() {} } },
    });
    const response = { status() { return this; }, send() { assert.ok(stored); acknowledged = true; } };
    await api.ReceivePaymentEvent({ body: { id: 'event', type: 'payment.success', data: { object: { id: 7 } } } }, response, error => { throw error; });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(stored.state, 'pending'); assert.ok(stored.nextAttemptAt > new Date()); assert.equal(applied, 0);
    stored.nextAttemptAt = new Date(0);
    await api.processPaymentEvents();
    assert.equal(stored.state, 'complete'); assert.equal(applied, 1);
    await api.processPaymentEvents(); assert.equal(applied, 1);
});

function inbox({ remote, missingPayment = false, failWrite = false } = {}) {
    let stored;
    const calls = { urls: [], applied: [], writes: [], acknowledgements: [] };
    const apply = async (kind, data) => {
        if (failWrite) throw new Error('database unavailable');
        calls.applied.push({ kind, data });
        return data;
    };
    const api = load('src/logic/payment-events.ts', {
        './provider-recovery': { recoverProviderOrder: async () => {} },
        '../models/payment-event': {
            create: async row => {
                if (stored) throw { code: 11000 };
                stored = { ...row, state: 'pending', attempts: 0, nextAttemptAt: new Date(0) };
            },
            findOneAndUpdate: async () => {
                if (!stored || stored.state !== 'pending' || stored.nextAttemptAt > new Date()) return null;
                stored.state = 'processing'; stored.attempts++; return { ...stored };
            },
            updateOne: async (filter, update) => {
                Object.assign(stored, update.$set);
                for (const key of Object.keys(update.$unset || {})) delete stored[key];
            },
        },
        '../models/transactionmasters/paymentsmaster': {
            findOne: async () => missingPayment ? null : { _id: 'payment', paymentMasterId: 7 },
        },
        '../models/transactionmasters/ordermaster': {
            exists: async () => true,
            updateOne: async (filter, update) => {
                if (failWrite) throw new Error('database unavailable');
                calls.writes.push(update.$set); return { matchedCount: 1 };
            },
        },
        '../models/transactionmasters/mandatemaster': {
            findOne: async () => ({ _id: 'mandate', mandateOldReferenceId: 7 }),
            findByIdAndUpdate: (id, update) => ({ populate: async () => {
                if (failWrite) throw new Error('database unavailable');
                calls.writes.push(update.$set); return { _id: id, ...update.$set };
            } }),
        },
        '../utils/axios': { FintechPrimitivesServiceClient: { get: async url => {
            calls.urls.push(url); return { data: remote };
        } } },
        './payment-lifecycle': { applyPaymentSnapshot: async (payment, data) => apply('payment', data) },
        './purchase-effects': { applyPurchaseSnapshot: async data => apply('purchase', data) },
        '../utils/error-handler': { AppError: Error }, '../utils/logger': { logger: { error() {}, warn() {} } },
    });
    return {
        ...api, calls, stored: () => stored,
        recover: () => { missingPayment = false; failWrite = false; stored.nextAttemptAt = new Date(0); },
        deliver: async type => {
            const response = { status(code) { calls.acknowledgements.push(code); return this; }, send() { assert.ok(stored); } };
            await api.ReceivePaymentEvent({ body: { id: 'event', type, data: { object: { id: 7 } } } }, response, error => { throw error; });
            await new Promise(resolve => setImmediate(resolve));
        },
    };
}

for (const status of ['failed', 'rejected']) {
    test('payment.' + status + ' is applied once and duplicate deliveries are acknowledged', async () => {
        const remote = { id: 7, status: status.toUpperCase(), failed_reason: 'Bank declined payment' };
        const f = inbox({ remote });
        await f.deliver('payment.' + status); await f.deliver('payment.' + status);
        assert.equal(f.stored().state, 'complete');
        assert.deepEqual(f.calls.acknowledgements, [202, 202]);
        assert.deepEqual(f.calls.urls, ['/api/pg/payments/7']);
        assert.deepEqual(f.calls.applied, [{ kind: 'payment', data: remote }]);
    });
}
for (const state of ['failed', 'cancelled', 'reversed']) {
    test('mf_purchase.' + state + ' synchronizes authoritative purchase state', async () => {
        const remote = { id: 7, state, failure_code: 'payment_failure' };
        const f = inbox({ remote }); await f.deliver('mf_purchase.' + state);
        assert.equal(f.stored().state, 'complete');
        assert.deepEqual(f.calls.urls, ['/v2/mf_purchases/7']);
        assert.deepEqual(f.calls.applied, [{ kind: 'purchase', data: remote }]);
    });
}
for (const state of ['failed', 'cancelled']) {
    test('mf_purchase_plan.' + state + ' makes the SIP inactive', async () => {
        const f = inbox({ remote: { id: 7, state } }); await f.deliver('mf_purchase_plan.' + state);
        assert.equal(f.stored().state, 'complete');
        assert.deepEqual(f.calls.urls, ['/v2/mf_purchase_plans/7']);
        assert.equal(f.calls.writes[0].transactionPlanStatus, state);
        assert.equal(f.calls.writes[0]['sipDetails.isActive'], false);
    });
}
for (const status of ['rejected', 'cancelled']) {
    test('mandate.' + status + ' disables the mandate', async () => {
        const f = inbox({ remote: { id: 7, mandate_status: status.toUpperCase() } }); await f.deliver('mandate.' + status);
        assert.equal(f.stored().state, 'complete');
        assert.deepEqual(f.calls.urls, ['/api/pg/mandates/7']);
        assert.equal(f.calls.writes[0].status, 'inactive');
        assert.equal(f.calls.writes[0].providerStatus, status);
    });
}
test('a delayed failure event cannot overwrite the current provider success', async () => {
    const remote = { id: 7, status: 'SUCCESS' };
    const f = inbox({ remote }); await f.deliver('payment.failed');
    assert.deepEqual(f.calls.applied, [{ kind: 'payment', data: remote }]);
});
test('a failure arriving before the local payment is synchronized is retried', async () => {
    const f = inbox({ remote: { id: 7, status: 'FAILED' }, missingPayment: true });
    await f.deliver('payment.failed');
    assert.equal(f.stored().state, 'pending'); assert.equal(f.calls.applied.length, 0);
    f.recover(); await f.processPaymentEvents();
    assert.equal(f.stored().state, 'complete'); assert.equal(f.calls.applied.length, 1);
});
for (const type of ['payment.failed', 'mf_purchase.failed', 'mf_purchase_plan.failed', 'mandate.rejected']) {
    test(type + ' remains retryable if its database write fails', async () => {
        const f = inbox({ remote: { id: 7, state: 'failed', status: 'FAILED', mandate_status: 'REJECTED' }, failWrite: true });
        await f.deliver(type);
        assert.equal(f.stored().state, 'pending'); assert.match(f.stored().lastError, /database unavailable/);
        assert.ok(f.stored().nextAttemptAt > new Date());
        f.recover(); await f.processPaymentEvents();
        assert.equal(f.stored().state, 'complete'); assert.equal(f.stored().lastError, undefined);
    });
}
test('malformed provider snapshots are retained for retry rather than clearing failure state', async () => {
    for (const type of ['mf_purchase_plan.failed', 'mandate.rejected']) {
        const f = inbox({ remote: { id: 7 } }); await f.deliver(type);
        assert.equal(f.stored().state, 'pending'); assert.equal(f.calls.writes.length, 0);
    }
});

test('all registered failure webhook entry points use the durable inbox', () => {
    const receive = () => {};
    const definitions = [
        ['payment', 'HandleWebhookEventPayment', 'PAYMENT_EVENTS_URL', ['payment.failed', 'payment.rejected']],
        ['purchases', 'HandleWebhookEventPurchases', 'PURCHASE_EVENTS_URL', ['mf_purchase.failed', 'mf_purchase.cancelled', 'mf_purchase.reversed']],
        ['purchaseplan', 'HandleWebhookEventPurchasePlan', 'PURCHASE_PLAN_EVENTS_URL', ['mf_purchase_plan.failed', 'mf_purchase_plan.cancelled']],
        ['mandate', 'HandleWebhookEventMandate', 'MANDE_EVENTS_URL', ['mandate.rejected', 'mandate.cancelled']],
    ];
    for (const [file, handler, registrations, events] of definitions) {
        const api = load('src/webhooks/' + file + '.ts', {
            '../logic/payment-events': { ReceivePaymentEvent: receive },
            '../constants/fintech-primitives': { WEBHOOKS_URLS: { PAYMENT: '/payment', PURCHASE: '/purchase', PURCHASE_PLAN: '/purchaseplan', MANDATE: '/mandate' } },
        });
        assert.equal(api[handler], receive);
        for (const event of events) assert.ok(api[registrations].some(item => item.event === event && item.url));
    }
});
