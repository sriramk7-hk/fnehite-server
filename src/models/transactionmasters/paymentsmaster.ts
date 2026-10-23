import DB from "../../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../../constants";
import { PAYMENT_METHODS, PAYMENT_STATUS } from "../../enums/transaction";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const paymentSchema = new mongoose.Schema({
    paymentMasterId: { type: Number, required: false, unique: true },
    uniqueBundleOrderId: { type: String },
    orderId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.ORDERS, required: false },
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
    bankAccountId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.BANK_ACCOUNTS },
    gatewayTransactionId: { type: String }, // ID from Stripe/Razorpay/etc.
    paymentMethod: { type: String, enum: Object.values(PAYMENT_METHODS) },
    mandateId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.MANDATES },
    tokenUrl: { type: String }, // URL for completing payment (if applicable)
    amount: { type: mongoose.Schema.Types.Decimal128 },
    status: { type: String, enum: Object.values(PAYMENT_STATUS) },
    errorCode: { type: String },
    errorReason: { type: String },
    paidAt: { type: Date }
}, { timestamps: true })

paymentSchema.plugin(paginate)

const PaymentModel = mongoose.model(constants.RELATIONAL_DB_NAMES.PAYMENTS, paymentSchema);
export default PaymentModel

export const createPayment = async (txObj: Record<string, any>) => {
  return await PaymentModel.create(txObj);
}

export const updatePayment = async (paymentId: string, updateObj: Record<string, any>) => {
    let IdObj = DB.getObjectId(paymentId);
    return await PaymentModel.findOneAndUpdate({ _id: IdObj }, updateObj, { new: true });
}

export const getPaymentById = async (paymentId: string) => {
    let IdObj = DB.getObjectId(paymentId);
    return await PaymentModel.findOne({ _id: IdObj });
}

export const getPaymentByMasterId = async (paymentMasterId: number) => {
    return await PaymentModel.findOne({ paymentMasterId });
}

export const getLastestPaymentByOrderId = async (orderId: string) => {
    let IdObj = DB.getObjectId(orderId);
    return await PaymentModel.findOne({ orderId: IdObj }).sort({ createdAt: -1 });
}

export const getLastestPaymentByUniqueBundleOrderId = async (uniqueBundleOrderId: string) => {
    return await PaymentModel.findOne({ uniqueBundleOrderId }).sort({ createdAt: -1 });
}

// Successful payment cannot be regressed by a delayed gateway event.
export const updatePaymentFromWebhook = async (paymentId: string, updateObj: Record<string, any>) => {
    return await PaymentModel.findOneAndUpdate({
        _id: DB.getObjectId(paymentId),
        ...(updateObj.status !== PAYMENT_STATUS.SUCCESS ? { status: { $ne: PAYMENT_STATUS.SUCCESS } } : {}),
    }, updateObj, { new: true });
};
