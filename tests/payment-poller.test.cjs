const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');
const { createPaymentPoller } = load('../fnehite-mvp/utils/payment-poller.ts');
const flush = () => new Promise(resolve => setImmediate(resolve));

test('pending payments stop automatic polling after one minute', async () => {
    let now = 0, calls = 0, scheduled;
    const poller = createPaymentPoller({ check: async () => { calls++; return { collectionOutcome: 'pending' }; }, active: () => true,
        now: () => now, schedule: callback => { scheduled = callback; return 1; }, cancel: () => { scheduled = undefined; } });
    poller.start(); await flush();
    while (scheduled) { const tick = scheduled; scheduled = undefined; now += 3000; tick(); await flush(); }
    assert.equal(now, 60000); assert.equal(calls, 21); assert.equal(scheduled, undefined);
    poller.start(); await flush(); assert.equal(calls, 22); // Explicit Check status remains available.
    poller.stop();
});
test('a stopped or superseded async check cannot restart a timer', async () => {
    let resolve, scheduled = 0;
    const poller = createPaymentPoller({ check: () => new Promise(done => { resolve = done; }), active: () => true,
        schedule: () => { scheduled++; return 1; }, cancel: () => {} });
    poller.start(); poller.stop(); resolve({ collectionOutcome: 'pending' }); await flush();
    assert.equal(scheduled, 0);
});
test('background, failure, and confirmed completion stop automatic polling', async () => {
    for (const [active, result] of [[false, {}], [true, { collectionOutcome: 'failed' }], [true, { purchaseStatus: 'completed' }], [true, { purchaseStatus: 'failed' }]]) {
        let scheduled = 0;
        const poller = createPaymentPoller({ check: async () => result, active: () => active,
            schedule: () => { scheduled++; return 1; }, cancel: () => {} });
        poller.start(); await flush(); assert.equal(scheduled, 0);
    }
});
