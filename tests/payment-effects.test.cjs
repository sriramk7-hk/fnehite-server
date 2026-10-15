const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');

function fixture({ failGoalOnce = false, legacy = false } = {}) {
    const tx = { _id: 'tx', orderId: 'order', investorId: 'investor', fundId: 'fund', amount: 100, units: 0, effectsManaged: !legacy };
    const order = { _id: 'order', status: 'submitted', isLinkedToGoal: true, goalId: 'goal' };
    const holding = { folios: [], investedAmount: 0, totalUnits: 0, appliedPurchaseEffects: [] };
    const goal = { currentAmount: 0, appliedPurchaseEffects: [] };
    const update = (document, filter, changes) => {
        const markers = filter.appliedPurchaseEffects;
        if (markers?.$ne && document.appliedPurchaseEffects.includes(markers.$ne)) return;
        if (markers?.$nin?.some(key => document.appliedPurchaseEffects.includes(key))) return;
        if (markers?.$all?.some(key => !document.appliedPurchaseEffects.includes(key))) return;
        for (const [key, value] of Object.entries(changes.$inc || {})) document[key] += value;
        for (const [key, value] of Object.entries(changes.$addToSet || {})) if (!document[key].includes(value)) document[key].push(value);
        if (changes.$push?.folios) document.folios.push(changes.$push.folios);
        if (changes.$pull?.folios) document.folios = document.folios.filter(folio => folio.purchaseEffect !== changes.$pull.folios.purchaseEffect);
        Object.assign(document, changes.$set || {});
    };
    const api = load('src/logic/purchase-effects.ts', {
        './provider-recovery': { recoverProviderOrder: async () => {} },
        '../models/transactionmasters/transactionmaster': { findOne: async () => tx,
            findOneAndUpdate: async () => tx, updateOne: async (filter, changes) => update(tx, filter, changes) },
        '../models/transactionmasters/ordermaster': { findById: async () => order,
            updateOne: async (filter, changes) => update(order, filter, changes) },
        '../models/investormasters/holdingsmaster': { updateOne: async (filter, changes) => update(holding, filter, changes) },
        '../models/investormasters/goalmaster': { updateOne: async (filter, changes) => {
            if (failGoalOnce) { failGoalOnce = false; throw new Error('database unavailable'); }
            update(goal, filter, changes);
        } },
        '../models/mutualfundsmaster': {}, '../utils/error-handler': { AppError: Error },
    });
    const remote = { id: 'fp', state: 'successful', allotted_units: 10, folio_number: 'folio' };
    return { ...api, holding, goal, tx, order, remote };
}

test('duplicate purchase snapshots credit holdings and goals exactly once', async () => {
    const f = fixture();
    await f.applyPurchaseSnapshot(f.remote); await f.applyPurchaseSnapshot(f.remote);
    assert.equal(f.holding.investedAmount, 100); assert.equal(f.holding.totalUnits, 10); assert.equal(f.goal.currentAmount, 100);
});
test('replay repairs a crash between holdings and goal writes without duplicate credit', async () => {
    const f = fixture({ failGoalOnce: true });
    await assert.rejects(f.applyPurchaseSnapshot(f.remote));
    assert.equal(f.holding.investedAmount, 100); assert.equal(f.goal.currentAmount, 0);
    await f.applyPurchaseSnapshot(f.remote);
    assert.equal(f.holding.investedAmount, 100); assert.equal(f.goal.currentAmount, 100);
});
test('reversal is applied once and cannot regress on delayed success', async () => {
    const f = fixture();
    await f.applyPurchaseSnapshot(f.remote);
    await f.applyPurchaseSnapshot({ ...f.remote, state: 'reversed' });
    await f.applyPurchaseSnapshot({ ...f.remote, state: 'reversed' });
    await f.applyPurchaseSnapshot(f.remote);
    assert.equal(f.holding.investedAmount, 0); assert.equal(f.holding.totalUnits, 0); assert.equal(f.goal.currentAmount, 0); assert.equal(f.holding.folios.length, 0);
});
test('pending snapshots and unmigrated historical records cannot credit balances', async () => {
    const f = fixture(); await f.applyPurchaseSnapshot({ ...f.remote, state: 'submitted' });
    assert.equal(f.holding.investedAmount, 0);
    const legacy = fixture({ legacy: true }); await assert.rejects(legacy.applyPurchaseSnapshot(legacy.remote), /migration/);
    assert.equal(legacy.holding.investedAmount, 0);
});

test('failed and cancelled purchases update orders without crediting holdings or goals', async () => {
    for (const state of ['failed', 'cancelled']) {
        const f = fixture();
        await f.applyPurchaseSnapshot({ ...f.remote, state, failure_code: 'payment_failure', gateway: 'bse' });
        assert.equal(f.order.status, state); assert.equal(f.tx.status, state);
        assert.equal(f.order.errorCode, 'payment_failure');
        assert.equal(f.holding.investedAmount, 0); assert.equal(f.holding.totalUnits, 0); assert.equal(f.goal.currentAmount, 0);
    }
});
