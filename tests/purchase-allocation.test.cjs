// Run with: node tests/purchase-allocation.test.cjs
require('ts-node/register/transpile-only');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const mongoose = require('mongoose');
const allocation = require('../src/logic/purchase-allocation');
const { planAllocationRepair } = require('../src/logic/purchase-allocation-repair');
const { ORDER_STATUS: O, PAYMENT_STATUS: P, TRANSACTION_STATUS: T } = require('../src/enums/transaction');
const paid = { _id: 'payment', status: P.SUCCESS };
const order = (id, status = O.SUBMITTED, date = '2026-10-26') => ({ _id: id, status, scheduledOn: allocation.parseScheduledOn(date) });

// Exercise real handlers without connecting to MongoDB, Redis, or the provider.
function isolated(relativePath, overrides = {}) {
    const filename = path.resolve(__dirname, relativePath);
    const loaded = new Module(filename, module);
    loaded.filename = filename;
    loaded.paths = Module._nodeModulePaths(path.dirname(filename));
    const nativeRequire = loaded.require.bind(loaded);
    loaded.require = id => {
        if (Object.hasOwn(overrides, id)) return overrides[id];
        if (id.endsWith('/purchase-allocation')) return allocation;
        if (id.includes('/enums/')) return nativeRequire(id);
        if (id.endsWith('/logger')) return { logger: { error() {}, info() {} } };
        if (id.endsWith('/fintech-primitives')) return { WEBHOOKS_URLS: {} };
        if (id.endsWith('/constants')) return { SUCCESS: 'success', REDIS_CACHE_KEY_HEADER: {} };
        if (id.startsWith('.')) return {};
        return nativeRequire(id);
    };
    loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText, filename);
    return loaded.exports;
}
test('calendar dates validate strictly and serialize without timezone shifts', () => {
    assert.equal(allocation.parseScheduledOn('2026-10-26').toISOString(), '2026-10-26T00:00:00.000Z');
    assert.equal(allocation.scheduledOnDate(new Date('2026-10-26T00:00:00Z')), '2026-10-26');
    for (const invalid of [null, '', '2026-02-30', '2026-2-03', 'not a date', '2026-10-26T00:00:00Z']) assert.equal(allocation.parseScheduledOn(invalid), null);
});

test('allocation mapping preserves decimal precision and validates NAV calendar dates', () => {
    const { updates, invalidFields } = allocation.purchaseAllocationUpdates({
        allotted_units: '1.123456789012345678901234567890123',
        purchased_amount: 499.97, purchased_price: '296.0196', allotted_nav_date: '2026-10-26',
    });
    assert.deepEqual(invalidFields, []);
    assert.equal(updates.allottedUnits.toString(), '1.123456789012345678901234567890123');
    assert.equal(updates.purchasedAmount.toString(), '499.97');
    assert.equal(updates.purchasedPrice.toString(), '296.0196');
    assert.equal(updates.allottedNavDate.toISOString(), '2026-10-26T00:00:00.000Z');
    assert.equal(allocation.purchaseAllocationUpdates({ allotted_units: 0 }).updates.allottedUnits.toString(), '0');
    assert.deepEqual(allocation.purchaseAllocationUpdates({ purchased_amount: null }), { updates: {}, invalidFields: [] });

    for (const invalid of ['', ' ', '500x', '0x10', '-1', -1, NaN, Infinity, 'NaN', 'Infinity', true, {}, '1e99999',
        '1.1234567890123456789012345678901234']) {
        assert.deepEqual(allocation.purchaseAllocationUpdates({ allotted_units: invalid }), {
            updates: {}, invalidFields: ['allotted_units'],
        });
    }
    for (const invalid of ['', '2026-02-30', '2026-2-03', '2026-10-26T00:00:00Z', 123]) {
        assert.deepEqual(allocation.purchaseAllocationUpdates({ allotted_nav_date: invalid }), {
            updates: {}, invalidFields: ['allotted_nav_date'],
        });
    }
});

test('order schema retains optional allocation fields as Decimal128 and Date', () => {
    const { default: Order } = isolated('../src/models/transactionmasters/ordermaster.ts', {
        '../../utils/db': { getInstance: () => mongoose },
        '../../constants': { RELATIONAL_DB_NAMES: {
            ORDERS: 'AllocationTestOrders', INVESTOR_PROFILE: 'Investor', FUNDS: 'Fund',
            GOALS: 'Goal', MANDATES: 'Mandate', BANK_ACCOUNTS: 'BankAccount',
        } },
    });
    try {
        const legacy = new Order({ totalAmount: 500 });
        assert.equal(legacy.validateSync(), undefined);
        for (const key of ['allottedUnits', 'purchasedAmount', 'purchasedPrice', 'allottedNavDate']) {
            assert.equal(legacy[key], undefined);
        }
        const populated = new Order({ totalAmount: 500, ...allocation.purchaseAllocationUpdates({
            allotted_units: '1.689', purchased_amount: '499.97', purchased_price: '296.0196',
            allotted_nav_date: '2026-10-26',
        }).updates });
        assert.equal(populated.validateSync(), undefined);
        const stored = populated.toObject();
        for (const key of ['allottedUnits', 'purchasedAmount', 'purchasedPrice']) {
            assert.ok(stored[key] instanceof mongoose.Types.Decimal128);
        }
        assert.equal(stored.purchasedAmount.toString(), '499.97');
        assert.equal(stored.totalAmount.toString(), '500');
        assert.equal(stored.allottedNavDate.toISOString(), '2026-10-26T00:00:00.000Z');
    } finally {
        mongoose.deleteModel('AllocationTestOrders');
    }
});

function allocationWebhookFixture(orderOverrides = {}) {
    const orders = [
        { _id: 'target', status: O.SUBMITTED, orderType: 'LUMPSUM', totalAmount: 500,
            isLinkedToGoal: true, goalId: 'goal', ...orderOverrides },
        { _id: 'sibling', status: O.SUBMITTED, orderType: 'LUMPSUM', totalAmount: 500,
            uniqueBundleOrderId: orderOverrides.uniqueBundleOrderId },
    ];
    const calls = { orders: [], transactions: [], holdings: [], goals: [], warnings: [], lookups: [], reconcile: [] };
    const events = new Set();
    const webhook = isolated('../src/webhooks/purchases.ts', {
        '../utils/error-handler': { AppError: class extends Error {} },
        '../utils/logger': { logger: { warn: (...args) => calls.warnings.push(args), error() {} } },
        '../models/webhooksevent': {
            getEventByMasterId: async id => events.has(id),
            createWebhooksEvent: async event => events.add(event.webhooksMasterId),
        },
        '../models/transactionmasters/ordermaster': {
            __esModule: true,
            default: { updateOne: async () => {} },
            getOrderById: async id => orders.find(order => order._id === id),
            updateOrderById: async (id, update) => {
                calls.orders.push({ id, update });
                Object.assign(orders.find(order => order._id === id), update);
            },
        },
        '../models/transactionmasters/transactionmaster': {
            getTransactionByMfPurchaseReferenceId: async id => {
                calls.lookups.push(id);
                return id === 'mfp_target' ? { _id: 'tx', orderId: 'target', investorId: 'investor', fundId: 'fund', amount: 500 } : null;
            },
            updateTransactionById: async (id, update) => calls.transactions.push({ id, update }),
        },
        '../models/mutualfundsmaster': { getFundByISIN: async () => ({ _id: 'fund' }) },
        '../models/investormasters/holdingsmaster': {
            addToHolding: async (...args) => calls.holdings.push(args), updateHoldingsFolio: async () => {},
        },
        '../models/investormasters/goalmaster': { increaseGoalCurrentAmount: async (...args) => calls.goals.push(args) },
        '../utils/redis': { del: async () => {} },
        '../logic/record-only-reconcile': { scheduleReconcileRecordOnly: id => calls.reconcile.push(id) },
    });
    const invoke = async (purchase = {}, type = 'mf_purchase.successful', id = 'event') => {
        let error;
        await webhook.HandleWebhookEventPurchases({ body: {
            id, type, time: '2026-10-26T12:00:00Z', data: { object: {
                object: 'mf_purchase', id: 'mfp_target', state: O.SUCCESSFUL, amount: 500,
                folio_number: 'folio', scheme: 'TESTISIN', allotted_units: '1.689',
                purchased_amount: '499.97', purchased_price: '296.0196', allotted_nav_date: '2026-10-26',
                ...purchase,
            } },
        } }, {}, err => { error = err; });
        return error;
    };
    return { orders, calls, invoke };
}

test('successful allocation updates only the matching standalone, bundle or cart order', async () => {
    for (const uniqueBundleOrderId of [undefined, 'BUNDLE_group', 'CART_group']) {
        const fixture = allocationWebhookFixture({ uniqueBundleOrderId });
        assert.equal(await fixture.invoke(), undefined);
        const { orders, calls } = fixture;
        assert.deepEqual(calls.lookups, ['mfp_target']);
        assert.equal(calls.orders.length, 1);
        assert.equal(calls.orders[0].id, 'target');
        assert.equal(calls.orders[0].update.status, O.SUCCESSFUL);
        assert.equal(orders[0].allottedUnits.toString(), '1.689');
        assert.equal(orders[0].purchasedAmount.toString(), '499.97');
        assert.equal(orders[0].purchasedPrice.toString(), '296.0196');
        assert.equal(orders[0].allottedNavDate.toISOString(), '2026-10-26T00:00:00.000Z');
        assert.equal(orders[0].totalAmount, 500);
        assert.equal(orders[1].status, O.SUBMITTED);
        assert.equal(orders[1].allottedUnits, undefined);
        assert.deepEqual(calls.transactions, [{ id: 'tx', update: { folioNumber: 'folio', status: T.SUCCESS } }]);
        assert.deepEqual(calls.holdings, [['investor', 'fund', 500, 0]]);
        assert.deepEqual(calls.goals, [['goal', 500]]);
        assert.deepEqual(calls.reconcile, ['investor']);
        assert.match((await fixture.invoke()).message, /Event already processed/);
        assert.equal(calls.orders.length, 1);
        assert.equal(calls.holdings.length, 1);
        assert.equal(calls.goals.length, 1);
    }
});

test('partial or malformed allocations preserve saved values and still settle the order', async () => {
    const fixture = allocationWebhookFixture({ allottedUnits: '2', purchasedPrice: '250',
        allottedNavDate: new Date('2026-10-25T00:00:00Z') });
    assert.equal(await fixture.invoke({ allotted_units: null, purchased_price: undefined, allotted_nav_date: '2026-02-30' }), undefined);
    const saved = fixture.orders[0];
    assert.equal(saved.status, O.SUCCESSFUL);
    assert.equal(saved.allottedUnits, '2');
    assert.equal(saved.purchasedAmount.toString(), '499.97');
    assert.equal(saved.purchasedPrice, '250');
    assert.equal(saved.allottedNavDate.toISOString(), '2026-10-25T00:00:00.000Z');
    assert.deepEqual(fixture.calls.warnings[0][1], { purchaseId: 'mfp_target', orderId: 'target', fields: ['allotted_nav_date'] });
    assert.equal(fixture.calls.transactions[0].update.status, T.SUCCESS);
});

test('only successful events for non-SIP lumpsum orders store allocations', async () => {
    const scenarios = [
        [{}, { state: O.PENDING }, 'mf_purchase.created'],
        [{}, { state: O.SUBMITTED }, 'mf_purchase.submitted'],
        [{}, { state: O.FAILED }, 'mf_purchase.failed'],
        [{}, { state: O.PENDING }, 'mf_purchase.successful'],
        [{}, {}, 'mf_purchase.review_completed'],
        [{ isSIPPlanOrder: true }, {}, 'mf_purchase.successful'],
        [{ orderType: 'SIP' }, {}, 'mf_purchase.successful'],
        [{}, { id: 'mfp_unknown' }, 'mf_purchase.successful'],
    ];
    for (const [overrides, purchase, eventType] of scenarios) {
        const fixture = allocationWebhookFixture(overrides);
        assert.equal(await fixture.invoke(purchase, eventType), undefined);
        for (const key of ['allottedUnits', 'purchasedAmount', 'purchasedPrice', 'allottedNavDate']) {
            assert.equal(fixture.orders[0][key], undefined);
        }
    }
});
test('paid submitted orders await allocation; successful orders are complete', () => {
    const waiting = allocation.purchaseStatus([order('one')], paid);
    assert.equal(waiting.isPaymentSuccess, true);
    assert.equal(waiting.isOrderComplete, false);
    assert.equal(waiting.isAwaitingUnitsAllocation, true);
    assert.equal(waiting.scheduledOn, '2026-10-26');
    const complete = allocation.purchaseStatus([order('one', O.SUCCESSFUL)], paid);
    assert.equal(complete.isOrderComplete, true);
    assert.equal(complete.isAwaitingUnitsAllocation, false);
});
test('only explicit payment success enables allocation waiting', () => {
    for (const status of [P.INITIATED, P.PENDING, P.APPROVED, P.SUBMITTED]) {
        const result = allocation.purchaseStatus([order('one')], { status });
        assert.equal(result.isPaymentPending, true);
        assert.equal(result.isAwaitingUnitsAllocation, false);
        assert.equal(result.isPaymentFailed, false);
    }
    assert.equal(allocation.purchaseStatus([order('one')], { status: P.FAILED }).isPaymentFailed, true);
});
test('mixed bundles preserve per-fund states and never claim all funds completed', () => {
    const result = allocation.purchaseStatus([
        order('one', O.SUCCESSFUL), order('two'), order('three', O.SUBMITTED, '2026-10-27'), order('four', O.FAILED),
    ], paid);
    assert.equal(result.isOrderComplete, false);
    assert.equal(result.isAwaitingUnitsAllocation, true);
    assert.equal(result.scheduledOn, null);
    assert.equal(result.orders[3].orderStatus, O.FAILED);
    assert.equal(result.orders[2].scheduledOn, '2026-10-27');
    assert.equal(allocation.purchaseStatus([order('one'), order('two')], paid).scheduledOn, '2026-10-26');
    assert.equal(allocation.purchaseStatus([order('one'), order('two', O.SUBMITTED, null)], paid).scheduledOn, null);
});
test('payment acknowledgement preserves terminal orders, old attempts and SIP installments', async () => {
    const records = [
        { ...order('one', O.CONFIRMED), orderType: 'LUMPSUM' },
        { ...order('two', O.SUCCESSFUL), orderType: 'LUMPSUM' },
        { ...order('three', O.FAILED), orderType: 'LUMPSUM' },
        { ...order('four', O.CANCELLED), orderType: 'LUMPSUM' },
        { ...order('five', O.REVERSED), orderType: 'LUMPSUM' },
        { ...order('sip', O.CONFIRMED), orderType: 'LUMPSUM', isSIPPlanOrder: true },
        { ...order('unrelated', O.CONFIRMED), orderType: 'LUMPSUM' },
    ];
    let paymentLookup;
    const service = isolated('../src/logic/purchase-payment.ts', {
        '../models/transactionmasters/transactionmaster': {
            find: query => { paymentLookup = query; return { select: () => ({ lean: async () => records.slice(0, 6).map(o => ({ orderId: o._id })) }) }; },
        },
        '../models/transactionmasters/ordermaster': {
            updateMany: async (filter, update) => {
                for (const item of records) {
                    if (filter._id.$in.includes(item._id) && filter.status.$in.includes(item.status) &&
                        item.orderType === filter.orderType && item.isSIPPlanOrder !== true) Object.assign(item, update.$set);
                }
            },
        },
    });
    await service.acknowledgePurchasePayment({ status: P.PENDING });
    assert.equal(paymentLookup, undefined);
    await service.acknowledgePurchasePayment(paid);
    await service.acknowledgePurchasePayment(paid);
    assert.equal(paymentLookup.paymentId, 'payment');
    assert.deepEqual(records.map(o => o.status), [O.SUBMITTED, O.SUCCESSFUL, O.FAILED, O.CANCELLED, O.REVERSED, O.CONFIRMED, O.CONFIRMED]);
});
test('completion endpoint accepts single and batch waiting states', async () => {
    for (const batch of [false, true]) {
        let ackCount = 0;
        let response;
        const records = batch ? [order('one'), order('two')] : [order('one')];
        const controller = isolated('../src/controller/mfPurchase.ts', {
            '../constants/cart': { isBatchedOrderId: () => batch },
            '../models/transactionmasters/ordermaster': {
                getOrderById: async () => records[0],
                getOrdersByUniqueBundleOrderId: async () => records,
            },
            '../models/transactionmasters/paymentsmaster': {
                getLastestPaymentByOrderId: async () => paid,
                getLastestPaymentByUniqueBundleOrderId: async () => paid,
            },
            '../logic/purchase-payment': { acknowledgePurchasePayment: async () => { ackCount++; } },
        });
        const res = { status: () => res, send: value => { response = value; } };
        await controller.CompleteLumpsumOrder({ body: { orderId: batch ? 'CART_group' : 'one' } }, res, error => { throw error; });
        assert.equal(ackCount, 1);
        assert.equal(response.isOrderComplete, false);
        assert.equal(response.isAwaitingUnitsAllocation, true);
        assert.equal(response.orders.length, records.length);
    }
});
test('payment webhook acknowledges success without frontend completion', async () => {
    let acknowledged;
    const webhook = isolated('../src/webhooks/payment.ts', {
        '../models/webhooksevent': { getEventByMasterId: async () => null, createWebhooksEvent: async () => {} },
        '../models/transactionmasters/paymentsmaster': {
            getPaymentByMasterId: async () => ({ ...paid, status: P.PENDING }),
            updatePaymentFromWebhook: async (id, update) => ({ _id: id, ...update }),
        },
        '../logic/purchase-payment': { acknowledgePurchasePayment: async value => { acknowledged = value; } },
    });
    await webhook.HandleWebhookEventPayment({
        body: { id: 'event', type: 'payment.success', time: new Date(), data: { object: { id: 1, status: 'SUCCESS' } } },
    }, {}, error => { throw error; });
    assert.equal(acknowledged.status, P.SUCCESS);
});
test('submitted webhook stores schedule with terminal guard; success settles transaction', async () => {
    let guardedUpdate;
    let txUpdate;
    let holdingsWrites = 0;
    const webhook = isolated('../src/webhooks/purchases.ts', {
        '../models/webhooksevent': { getEventByMasterId: async () => null, createWebhooksEvent: async () => {} },
        '../models/transactionmasters/ordermaster': {
            __esModule: true, default: { updateOne: async (query, update) => { guardedUpdate = { query, update }; } },
            getOrderById: async () => ({}), updateOrderById: async () => {},
        },
        '../models/transactionmasters/transactionmaster': {
            getTransactionByMfPurchaseReferenceId: async () => ({ _id: 'tx', orderId: 'order', investorId: 'investor', fundId: 'fund', amount: 500 }),
            updateTransactionById: async (id, update) => { txUpdate = update; },
        },
        '../models/mutualfundsmaster': { getFundByISIN: async () => ({ _id: 'fund' }) },
        '../models/investormasters/holdingsmaster': { addToHolding: async () => { holdingsWrites++; }, updateHoldingsFolio: async () => {} },
        '../utils/redis': { del: async () => {} },
        '../logic/record-only-reconcile': { scheduleReconcileRecordOnly() {} },
    });
    const invoke = (state, scheduled_on) => webhook.HandleWebhookEventPurchases({
        body: { id: state, type: 'mf_purchase.' + state, time: new Date(),
            data: { object: { id: 'mfp_one', state, scheduled_on, folio_number: 'folio' } } },
    }, {}, error => { throw error; });
    await invoke('submitted', '2026-10-26');
    assert.ok(guardedUpdate.query.status.$nin.includes(O.SUCCESSFUL));
    assert.equal(guardedUpdate.update.$set.scheduledOn.toISOString(), '2026-10-26T00:00:00.000Z');
    assert.equal(txUpdate, undefined);
    await invoke('submitted', 'invalid');
    assert.equal(guardedUpdate.update.$set.scheduledOn, undefined);
    await invoke('successful', '2026-10-26');
    assert.equal(txUpdate.status, T.SUCCESS);
    assert.equal(holdingsWrites, 1);
});
test('pending bundle transform preserves settled siblings and per-fund schedules', () => {
    const { TransformPendingOrders } = isolated('../src/logic/orders.ts');
    const records = [order('one', O.SUCCESSFUL), order('two'), order('three', O.FAILED)].map(o => ({
        ...o, uniqueBundleOrderId: 'CART_group', totalAmount: 500, orderType: 'LUMPSUM', items: [], placedAt: new Date(),
    }));
    const [group] = TransformPendingOrders(records, records.map(o => ({ orderId: o._id, transactionType: 'buy', paymentId: paid })));
    assert.equal(group.orders.length, 3);
    assert.equal(group.isFailed, true);
    assert.equal(group.isAwaitingUnitsAllocation, true);
    assert.equal(group.orders[0].orderStatus, O.SUCCESSFUL);
    assert.equal(group.orders[1].scheduledOn, '2026-10-26');
});
test('repair requires provider evidence and is rerunnable', () => {
    const tx = { status: T.SUCCESS, mfPurchaseReferenceId: 'mfp_one', units: 0 };
    const remote = { id: 'mfp_one', state: O.SUBMITTED, scheduled_on: '2026-10-26', folio_number: 'existing-folio' };
    const original = order('one', O.SUCCESSFUL, null);
    const plan = planAllocationRepair(original, tx, paid, remote, false);
    assert.equal(plan.reason, 'eligible');
    assert.equal(plan.orderUpdates.status, O.SUBMITTED);
    assert.equal(plan.transactionUpdates.status, T.PENDING);
    assert.equal(planAllocationRepair({ ...original, ...plan.orderUpdates }, { ...tx, ...plan.transactionUpdates }, paid, remote, false).reason, 'already_correct');
    for (const input of [
        [original, tx, paid, { ...remote, state: O.SUCCESSFUL }, false],
        [original, { ...tx, units: 10 }, paid, remote, false],
        [original, tx, paid, remote, true],
        [original, tx, { status: P.PENDING }, remote, false],
        [original, tx, paid, { ...remote, id: 'different' }, false],
    ]) {
        const skipped = planAllocationRepair(...input);
        assert.notEqual(skipped.reason, 'eligible');
        assert.deepEqual(skipped.orderUpdates, {});
        assert.deepEqual(skipped.transactionUpdates, {});
    }
});
