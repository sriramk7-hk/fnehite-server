import DB from "../../utils/db";
import constants from "../../constants";
import { CONSENT_STATUS, CONSENT_TYPE, CONSENT_VERIFIED_VIA } from "../../enums/transaction";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const HolderConsentSchema = new mongoose.Schema({
    holderId: { type: String, required: true },
    investorProfileId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, required: true },
    phoneNumber: { type: String, required: false },
    email: { type: String, required: false },
    otpSentAtPhone: { type: Date, required: false },
    otpSentAtEmail: { type: Date, required: false },
    phoneDeliveryStatus: { type: String, required: false },
    emailDeliveryStatus: { type: String, required: false },
    verifiedAt: { type: Date, required: false },
    verifiedVia: { type: String, enum: Object.values(CONSENT_VERIFIED_VIA), required: false },
    attempts: { type: Number, default: 0 },
    lockedOut: { type: Boolean, default: false },
}, { _id: false });

const ConsentRecordSchema = new mongoose.Schema({
    consentId: { type: String, required: true, unique: true, index: true },
    transactionType: { type: String, enum: Object.values(CONSENT_TYPE), required: true },
    orderId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.ORDERS, required: false, index: true },
    uniqueBundleOrderId: { type: String, required: false },
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, required: true },
    investmentAccountId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTMENT_ACCOUNT, required: false },
    holders: { type: [HolderConsentSchema], required: true, default: [] },
    status: { type: String, enum: Object.values(CONSENT_STATUS), default: CONSENT_STATUS.PENDING, required: true },
    requestedAt: { type: Date, default: Date.now, required: true },
    verifiedAt: { type: Date, required: false },
    expiresAt: { type: Date, required: true },
    ipAddress: { type: String, required: false },
    userAgent: { type: String, required: false },
    deviceId: { type: String, required: false },
    transactionSnapshot: { type: mongoose.Schema.Types.Mixed, required: false },
    failureReason: { type: String, required: false },
}, { timestamps: true });

ConsentRecordSchema.index({ investorId: 1, requestedAt: -1 });
ConsentRecordSchema.index({ status: 1, expiresAt: 1 });

const ConsentRecordModel = mongoose.model(constants.RELATIONAL_DB_NAMES.CONSENT_RECORDS, ConsentRecordSchema);
export default ConsentRecordModel;

export const createConsentRecord = async (obj: Record<string, any>) => {
    return await ConsentRecordModel.create(obj);
};

export const getConsentRecordByConsentId = async (consentId: string) => {
    return await ConsentRecordModel.findOne({ consentId });
};

export const getConsentRecordByOrderId = async (orderId: string) => {
    const idObj = DB.getObjectId(orderId);
    return await ConsentRecordModel.findOne({ orderId: idObj });
};

export const updateConsentRecordByConsentId = async (consentId: string, updateObj: Record<string, any>) => {
    return await ConsentRecordModel.findOneAndUpdate({ consentId }, { $set: updateObj }, { new: true });
};

export const findExpiredPendingConsents = async (asOf: Date = new Date()) => {
    return await ConsentRecordModel.find({ status: CONSENT_STATUS.PENDING, expiresAt: { $lt: asOf } });
};
