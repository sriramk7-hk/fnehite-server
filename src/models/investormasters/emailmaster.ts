import DB from "../../utils/db";
import { BELONGS_TO } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const EmailMasterSchema = new mongoose.Schema({
    emailMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    email: { type: String, required: true },
    isVerified: { type: Boolean, required: false, default: false },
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