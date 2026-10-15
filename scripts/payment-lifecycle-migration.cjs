/* Run with writers/workers stopped. Dry-run is the default; no provider calls. */
require('ts-node/register/transpile-only');
const { CHECKOUT_GROUP_STATE } = require('../src/enums/transaction');
const fs = require('node:fs');
const mongoose = require('mongoose');
require('dotenv').config({ quiet: true });

const apply = process.argv.includes('--apply');
const option = name => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };

async function main() {
    const uri = process.env.MONGO_URL || `mongodb://${process.env.MONGO_HOST}:${process.env.MONGO_PORT}/${process.env.MONGO_DB}`;
    await mongoose.connect(uri, { autoIndex: false, serverSelectionTimeoutMS: 5000 });
    const db = mongoose.connection.db;
    const txs = db.collection('transactions'), orders = db.collection('orders'), payments = db.collection('payments');
    const holdings = db.collection('holdings'), goals = db.collection('goals'), groups = db.collection('checkout_groups');
    const blockers = [];
    for (const [collection, fields] of [[txs, ['mfPurchaseReferenceId']], [orders, ['mfPurchasePlanReferenceId']],
        [orders, ['providerPurchaseId']], [payments, ['paymentMasterId']], [holdings, ['investorId', 'fundId']]]) {
        const duplicates = await collection.aggregate([
            { $match: Object.fromEntries(fields.map(field => [field, { $ne: null }])) },
            { $group: { _id: Object.fromEntries(fields.map(field => [field, '$' + field])), count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } }, { $count: 'count' },
        ]).toArray();
        if (duplicates[0]?.count) blockers.push(`${collection.collectionName}: ${duplicates[0].count} duplicate ${fields.join('/')} groups`);
    }
    const legacy = await txs.find({ transactionType: 'buy', mfPurchaseReferenceId: { $type: 'string' }, effectsManaged: { $ne: true } }).toArray();
    const ledgerPath = option('--ledger');
    const ledger = ledgerPath ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) : {};
    if (option('--template')) {
        fs.writeFileSync(option('--template'), JSON.stringify(Object.fromEntries(legacy.map(tx => [String(tx._id), {
            providerPurchaseId: tx.mfPurchaseReferenceId, holdingsCredited: null, goalIdsCredited: [], reversed: false,
        }])), null, 2) + '\n', { flag: 'wx' });
    }
    for (const tx of legacy) {
        const decision = ledger[String(tx._id)];
        if (!decision || decision.providerPurchaseId !== tx.mfPurchaseReferenceId || typeof decision.holdingsCredited !== 'boolean' ||
            !Array.isArray(decision.goalIdsCredited) || typeof decision.reversed !== 'boolean') {
            blockers.push(`Ledger decision required for transaction ${tx._id}`);
            continue;
        }
        if (decision.holdingsCredited && !await holdings.findOne({ investorId: tx.investorId, fundId: tx.fundId })) {
            blockers.push(`Missing historical holding for ${tx._id}; reconcile it before migration`);
        }
        if (decision.holdingsCredited && !decision.reversed) {
            const holding = await holdings.findOne({ investorId: tx.investorId, fundId: tx.fundId });
            if (!holding?.folios?.some(folio => folio.folioNumber === tx.folioNumber && Number(folio.amount) === Number(tx.amount))) blockers.push(`Folio allocation needs reconciliation for ${tx._id}`);
        }
        for (const goalId of decision.goalIdsCredited) {
            if (!mongoose.isValidObjectId(goalId) || !await goals.findOne({ _id: new mongoose.Types.ObjectId(goalId), investorId: tx.investorId })) {
                blockers.push(`Invalid historical goal for ${tx._id}`);
            }
        }
        const siblings = await txs.countDocuments({ orderId: tx.orderId, mfPurchaseReferenceId: { $type: 'string' } });
        if (siblings !== 1) blockers.push(`Order ${tx.orderId} has ${siblings} purchase references; reconcile its identity first`);
    }
    const grouped = await orders.aggregate([{ $match: { uniqueBundleOrderId: { $type: 'string' } } },
        { $group: { _id: '$uniqueBundleOrderId', orders: { $push: '$ROOT' } } }]).toArray();
    for (const entry of grouped) {
        const first = entry.orders[0];
        if (entry.orders.some(order => String(order.investorId) !== String(first.investorId) || order.orderType !== first.orderType)) blockers.push(`Mixed investor/type group ${entry._id}`);
    }
    console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', legacyPurchases: legacy.length, blockers }, null, 2));
    if (!apply) return;
    if (blockers.length) throw new Error('Migration blocked; no database writes performed');

    // Mark already-applied financial effects WITHOUT changing balances. Each write is repeatable.
    for (const tx of legacy) {
        const decision = ledger[String(tx._id)], key = `purchase:${tx.mfPurchaseReferenceId}`;
        const markers = decision.reversed ? [key, `${key}:reversed`] : [key];
        if (decision.holdingsCredited && !decision.reversed) {
            const holding = await holdings.findOne({ investorId: tx.investorId, fundId: tx.fundId });
            if (!holding.folios.some(folio => folio.purchaseEffect === key)) await holdings.updateOne({ _id: holding._id,
                folios: { $elemMatch: { folioNumber: tx.folioNumber, amount: Number(tx.amount), purchaseEffect: { $exists: false } } } },
                { $set: { 'folios.$.purchaseEffect': key } });
        }
        if (decision.holdingsCredited) await holdings.updateOne({ investorId: tx.investorId, fundId: tx.fundId },
            { $addToSet: { appliedPurchaseEffects: { $each: markers } } });
        for (const goalId of decision.goalIdsCredited) await goals.updateOne({ _id: new mongoose.Types.ObjectId(goalId) },
            { $addToSet: { appliedPurchaseEffects: { $each: markers } } });
        await orders.updateOne({ _id: tx.orderId }, { $set: { providerPurchaseId: tx.mfPurchaseReferenceId } });
        await txs.updateOne({ _id: tx._id }, { $set: { effectsManaged: true } });
    }
    // Restore checkout identity for legacy grouped orders. Unpaid selections require review.
    for (const entry of grouped) {
        const first = entry.orders[0];
        if (entry.orders.some(order => String(order.investorId) !== String(first.investorId))) throw new Error('Mixed investor legacy group');
        const hasPayment = await payments.findOne({ uniqueBundleOrderId: entry._id });
        const alreadyConsented = entry.orders.every(order => order.isConsentUpdated);
        const accepted = Boolean(hasPayment || alreadyConsented);
        const items = [];
        for (const order of entry.orders) {
            const fund = await db.collection('mutualfunds').findOne({ _id: order.items?.[0]?.fundId });
            items.push({ sourceItemId: String(order._id), isin: fund?.isin, amount: Number(order.totalAmount), orderId: String(order._id) });
        }
        await groups.updateOne({ _id: entry._id }, { $setOnInsert: { investorId: first.investorId,
            executionInvestorId: first.executedByInvestorId || first.investorId, kind: first.orderType, items,
            state: accepted ? CHECKOUT_GROUP_STATE.ACCEPTED : CHECKOUT_GROUP_STATE.REVIEW, ...(accepted ? { acceptedAt: new Date(), acceptedOrderIds: entry.orders.map(order => String(order._id)) } : {}),
            createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
    }
    // Null values participate in sparse unique indexes; missing values do not.
    for (const [collection, field] of [[payments, 'paymentMasterId'], [orders, 'providerPurchaseId'],
        [orders, 'mfPurchasePlanReferenceId'], [txs, 'mfPurchaseReferenceId']]) {
        await collection.updateMany({ [field]: { $type: 'null' } }, { $unset: { [field]: '' } });
        const indexes = await collection.indexes();
        const existing = indexes.find(index => Object.keys(index.key).length === 1 && index.key[field] === 1);
        if (existing && (!existing.unique || !existing.sparse)) await collection.dropIndex(existing.name);
        await collection.createIndex({ [field]: 1 }, { unique: true, sparse: true });
    }
    await holdings.createIndex({ investorId: 1, fundId: 1 }, { unique: true });
    console.log('Payment lifecycle migration completed. Balances were not changed.');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
