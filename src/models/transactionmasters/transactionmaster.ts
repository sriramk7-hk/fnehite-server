import paginate from "mongoose-paginate-v2";
import constants from "../../constants";
import { TRANSACTION_STATUS, TRANSACTION_TYPE } from "../../enums/transaction";
import DB from "../../utils/db";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const transactionSchema = new mongoose.Schema({

  orderId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.ORDERS, required: true },
  investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
  executedByInvestorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, required: false, index: true },
  fundId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, required: true },

  mfPurchaseReferenceId: { type: String, unique: true, sparse: true },
  mfPurchaseOldReferenceId: { type: Number },

  mfRedemptionReferenceId: { type: String },
  mfRedemptionOldReferenceId: { type: Number },

  // Financial Details
  transactionType: { type: String, enum: Object.values(TRANSACTION_TYPE) },
  amount: { type: mongoose.Schema.Types.Decimal128 },
  navAtExecution: { type: mongoose.Schema.Types.Decimal128, default: 0 },

  // These are filled AFTER the AMC confirms allotment (usually T+1 or T+2)
  units: { type: mongoose.Schema.Types.Decimal128, default: 0 },
  nav: { type: mongoose.Schema.Types.Decimal128, default: 0 },

  allotmentDate: { type: Date },
  folioNumber: { type: String },
  externalRtaId: { type: String },
  paymentId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.PAYMENTS },
  effectsManaged: { type: Boolean, default: false },
  snapshotLeaseUntil: Date,
  status: { type: String, enum: Object.values(TRANSACTION_STATUS) },
  placedAt: { type: Date, default: Date.now }
}, { timestamps: true })

transactionSchema.plugin(paginate)

const TransactionModel = mongoose.model(constants.RELATIONAL_DB_NAMES.TRANSACTIONS, transactionSchema);
export default TransactionModel

export const createTransaction = async (txObj: Record<string, any>) => {
  return await TransactionModel.create(txObj);
}

export const updateTransactionById = async (id: string, updateObj: Record<string, any>) => {
  const idObj = DB.getObjectId(id);
  return await TransactionModel.findOneAndUpdate({ _id: idObj }, updateObj, { new: true });
}

export const getTransactionById = async (id: string) => {
  const idObj = DB.getObjectId(id);
  return await TransactionModel.findOne({ _id: idObj });
}

export const getTransactionByMfPurchaseReferenceId = async (refId: string) => {
  return await TransactionModel.findOne({ mfPurchaseReferenceId: refId });
}

export const getTransactionByMfRedemptionReferenceId = async (refId: string) => {
  return await TransactionModel.findOne({ mfRedemptionReferenceId: refId });
}

export const getTransactionsByInvestorId = async (id: string, fundId?: string) => {
  const query: any = { investorId: DB.getObjectId(id) };
  if (fundId) query.fundId = DB.getObjectId(fundId);
  const transactions = await TransactionModel.find(query).populate([
    {
      path: 'fundId',
      populate: {
        path: 'amcId',
      }
    }, { path: "paymentId" }, { path: "orderId" }, { path: "investorId" }
  ]).sort({ placedAt: -1 });
  return transactions;
}

export const getTransactionsByOrderId = async (orderId: string) => {
  const idObj = DB.getObjectId(orderId);
  return await TransactionModel.find({ orderId: idObj });
}

export const getTransactionsByOrderIds = async (orderIds: string[]) => {
  const idObjs = orderIds.map(id => DB.getObjectId(id));
  return await TransactionModel.find({ orderId: { $in: idObjs } }).populate([{ path: "paymentId" }, { path: "fundId" }]);
}

export const getTransactionByOrderId = async (orderId: string) => {
  const idObj = DB.getObjectId(orderId);
  return await TransactionModel.findOne({ orderId: idObj }).populate("paymentId");
}