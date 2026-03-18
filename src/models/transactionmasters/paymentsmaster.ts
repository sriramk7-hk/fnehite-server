import DB from "../../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../../constants";
import { PAYMENT_METHODS, PAYMENT_STATUS } from "../../enums/transaction";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const paymentSchema = new mongoose.Schema({
    orderId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.ORDERS, required: true },
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
    bankAccountId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.BANK_ACCOUNTS },
    gatewayTransactionId: { type: String }, // ID from Stripe/Razorpay/etc.
    paymentMethod: { type: String, enum: Object.values(PAYMENT_METHODS) },
    mandateId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.MANDATES },
    amount: { type: mongoose.Schema.Types.Decimal128 },
    status: { type: String, enum: Object.values(PAYMENT_STATUS) },
    errorCode: { type: String },
    paidAt: { type: Date }
}, { timestamps: true })

paymentSchema.plugin(paginate)

const PaymentModel = mongoose.model(constants.RELATIONAL_DB_NAMES.PAYMENTS, paymentSchema);
export default PaymentModel

export const createPayment = async (txObj: Record<string, any>) => {
  return await PaymentModel.create(txObj);
}