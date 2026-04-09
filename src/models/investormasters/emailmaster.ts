import DB from "../../utils/db";
import { BELONGS_TO } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const EmailMasterSchema = new mongoose.Schema({
    emailMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    email: { type: String, required: true },
    isVerified: { type: Boolean, required: false, default: false },
    isPrimary: { type: Boolean, required: false, default: false },
    belongsTo: { type: String, required: false, enum: Object.values(BELONGS_TO) },
}, { timestamps: true })

const emailMasterModal = mongoose.model('email', EmailMasterSchema);
export default emailMasterModal;

export const createEmailMaster = async (emailMasterObj: Record<string, any>) => {
    let emailMaster = await emailMasterModal.create(emailMasterObj)
    return emailMaster;
}

export const getEmailMasterByEmail = async (email: string) => {
    let emailMaster = await emailMasterModal.findOne({ email })
    return emailMaster
}

export const getEmailMasterById = async (id: string) => {
    let IdObj = DB.getObjectId(id);
    let emailMaster = await emailMasterModal.findOne({ _id: IdObj })
    return emailMaster
}

export const getAllEmails = async () => {
    let emailMasters = await emailMasterModal.find()
    return emailMasters
}

export const getOneEmailMasterByInvestorId = async (id: string) => {
    let IdObj = DB.getObjectId(id);
    let emailMaster = await emailMasterModal.findOne({ investorProfileId: IdObj })
    return emailMaster
}

export const getEmailMasterByInvestorProfileId = async (investorProfileId: string) => {
    let IdObj = DB.getObjectId(investorProfileId);
    let emailMasters = await emailMasterModal.find({ investorProfileId: IdObj })
    return emailMasters
}

export const deleteEmailById = async (emailId: string) => {
    return await emailMasterModal.findByIdAndDelete(emailId);
}

export const setPrimaryEmailById = async (investorProfileId: string, emailId: string) => {
    await emailMasterModal.updateMany(
        { investorProfileId: DB.getObjectId(investorProfileId) },
        { $set: { isPrimary: false } }
    );
    await emailMasterModal.findByIdAndUpdate(emailId, { $set: { isPrimary: true } });
}