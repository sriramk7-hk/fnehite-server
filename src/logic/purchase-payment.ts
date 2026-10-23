import OrderModel from "../models/transactionmasters/ordermaster";
import TransactionModel from "../models/transactionmasters/transactionmaster";
import { ORDER_STATUS, ORDER_TYPE, PAYMENT_STATUS, TRANSACTION_TYPE } from "../enums/transaction";

// Match current payment associations so an old attempt cannot submit a retry.
export async function acknowledgePurchasePayment(payment: any) {
    if (payment?.status !== PAYMENT_STATUS.SUCCESS) return;
    const transactions = await TransactionModel.find({
        paymentId: payment._id, transactionType: TRANSACTION_TYPE.BUY,
    }).select("orderId").lean();
    await OrderModel.updateMany({
        _id: { $in: transactions.map(tx => tx.orderId) },
        orderType: ORDER_TYPE.LUMPSUM, isSIPPlanOrder: { $ne: true },
        status: { $in: [ORDER_STATUS.UNDER_REVIEW, ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.SUBMITTED] },
    }, { $set: { status: ORDER_STATUS.SUBMITTED } });
}
