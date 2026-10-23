import "dotenv/config";
import DB from "../utils/db";
import OrderModel from "../models/transactionmasters/ordermaster";
import TransactionModel from "../models/transactionmasters/transactionmaster";
import PaymentModel from "../models/transactionmasters/paymentsmaster";
import WebhooksEventModel from "../models/webhooksevent";
import { getMFOrder } from "../utils/purchases/mfpurchases";
import { planAllocationRepair } from "../logic/purchase-allocation-repair";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_TYPE } from "../enums/transaction";
import redisClient from "../utils/redis";
import { logger } from "../utils/logger";

const apply = process.argv.includes("--apply");
const report = (row: Record<string, unknown>) => console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", ...row }));

async function main() {
    const unknown = process.argv.slice(2).filter(arg => !["--apply", "--dry-run"].includes(arg));
    if (unknown.length || (apply && process.argv.includes("--dry-run"))) throw new Error("Use --dry-run (default) or --apply");
    await new Promise<void>((resolve, reject) => DB.init(err => err ? reject(err) : resolve()));
    if (apply) {
        const hello = await DB.getInstance().connection.db!.admin().command({ hello: 1 });
        if (!hello.setName && hello.msg !== "isdbgrid") throw new Error("Apply requires MongoDB transactions; no records changed");
    }
    const cursor = OrderModel.find({
        orderType: ORDER_TYPE.LUMPSUM, isSIPPlanOrder: { $ne: true },
        status: { $in: [ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.SUBMITTED] },
    }).lean().cursor();
    for await (const order of cursor) {
        const orderId = String(order._id);
        try {
            const transactions = await TransactionModel.find({ orderId: order._id, transactionType: TRANSACTION_TYPE.BUY }).lean();
            const tx = transactions[0];
            if (transactions.length !== 1 || !tx?.mfPurchaseReferenceId || !tx.paymentId) {
                report({ orderId, result: "skipped", reason: "missing_or_ambiguous_transaction" }); continue;
            }
            const payment = await PaymentModel.findById(tx.paymentId).lean();
            const successEvent = await WebhooksEventModel.exists({
                "eventData.id": tx.mfPurchaseReferenceId, type: "mf_purchase.successful",
            });
            let remote = await getMFOrder(tx.mfPurchaseReferenceId);
            let decision = planAllocationRepair(order, tx, payment, remote, Boolean(successEvent));
            if (decision.reason !== "eligible") {
                report({ orderId, result: "skipped", reason: decision.reason }); continue;
            }
            if (apply) {
                remote = await getMFOrder(tx.mfPurchaseReferenceId);
                const session = await DB.getInstance().startSession();
                try {
                    await session.withTransaction(async () => {
                        const latestOrder = await OrderModel.findById(order._id).session(session).lean();
                        const latestTx = await TransactionModel.findById(tx._id).session(session).lean();
                        const latestPayment = await PaymentModel.findById(tx.paymentId).session(session).lean();
                        if (!latestOrder || !latestTx ||
                            String(latestOrder.updatedAt) !== String(order.updatedAt) ||
                            String(latestTx.updatedAt) !== String(tx.updatedAt)) throw new Error("local_record_changed");
                        const settled = await WebhooksEventModel.findOne({
                            "eventData.id": tx.mfPurchaseReferenceId, type: "mf_purchase.successful",
                        }).session(session).lean();
                        decision = planAllocationRepair(latestOrder, latestTx, latestPayment, remote, Boolean(settled));
                        if (decision.reason !== "eligible") throw new Error(decision.reason);
                        // Always touch both records, even for schedule-only repairs:
                        // concurrent allocation writes cause a transaction conflict.
                        const orderResult = await OrderModel.updateOne(
                            { _id: order._id, updatedAt: order.updatedAt },
                            { $set: { ...decision.orderUpdates, updatedAt: new Date() } }, { session });
                        const txResult = await TransactionModel.updateOne(
                            { _id: tx._id, updatedAt: tx.updatedAt },
                            { $set: { ...decision.transactionUpdates, updatedAt: new Date() } }, { session });
                        if (orderResult.matchedCount !== 1 || txResult.matchedCount !== 1) throw new Error("local_record_changed");
                    });
                } finally { await session.endSession(); }
            }
            report({
                orderId, transactionId: String(tx._id), result: apply ? "updated" : "would_update",
                before: { orderStatus: order.status, transactionStatus: tx.status, scheduledOn: order.scheduledOn },
                after: { ...decision.orderUpdates, transaction: decision.transactionUpdates },
                financialTotals: "unchanged; review existing holdings/goal discrepancies separately",
            });
        } catch (error: any) {
            report({ orderId, result: "skipped", reason: error.message || "lookup_or_write_failed" });
        }
    }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(async () => {
    await DB.getInstance().disconnect();
    if (redisClient.isOpen) await redisClient.quit();
    logger.close();
});
