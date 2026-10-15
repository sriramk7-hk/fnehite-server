import paginate from "mongoose-paginate-v2";
import constants from "../../constants";
import { MANDATE_MAX_LIMIT, MANDATE_STATUS, MANDATE_TYPE } from "../../enums/transaction";
import DB from "../../utils/db";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const mandateSchema = new mongoose.Schema({
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
    providerStatus: String,
    lastVerifiedAt: Date,
    authorizationUrl: String,
    mandateName: { type: String },
    bankAccountId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.BANK_ACCOUNTS },
    mandateType: { type: String, enum: Object.values(MANDATE_TYPE), default: MANDATE_TYPE.E_MANDATE },
    mandateReferenceId: { type:  String },
    mandateOldReferenceId: { type: Number },
    maxAmount: { type: mongoose.Schema.Types.Decimal128, default: MANDATE_MAX_LIMIT },
    status: { type: String, enum: Object.values(MANDATE_STATUS), default: MANDATE_STATUS.PENDING_AUTH },
    startDate: { type: Date },
    endDate: { type: Date },
    nextDebitDate: { type: Date }

}, { timestamps: true })

mandateSchema.plugin(paginate)

const MandateModel = mongoose.model(constants.RELATIONAL_DB_NAMES.MANDATES, mandateSchema);
export default MandateModel

export const createMandate = async (mandateObj: Record<string, any>) => {
    return await MandateModel.create(mandateObj);
}

export const getMandatesByInvestorId = async (investorId: string) => {
    return await MandateModel.find({ investorId });
}

export const getAllMandates = async () => {
    return await MandateModel.find({}).populate('bankAccountId');
}

export const getMandatesBybankAccountIds = async (bankAccountIds: string[]) => {
    return await MandateModel.find({ bankAccountId: { $in: bankAccountIds } }).populate('bankAccountId');
}

export const getMandateById = async (mandateId: string) => {
    return await MandateModel.findById(mandateId).populate('bankAccountId');
}

export const getMandateByReferenceId = async (referenceId: string) => {
    return await MandateModel.findOne({ mandateReferenceId: referenceId }).populate('bankAccountId');
}

export const updateMandate = async (mandateId: string, updateObj: Record<string, any>) => {
    return await MandateModel.findByIdAndUpdate(mandateId, updateObj, { new: true });
}

export const updateMandateActive = async (mandateId: string) => {
    return await MandateModel.findByIdAndUpdate(mandateId, { status: MANDATE_STATUS.ACTIVE }, { new: true });
}

export const deleteMandate = async (mandateId: string) => {
    return await MandateModel.findByIdAndDelete(mandateId);
}