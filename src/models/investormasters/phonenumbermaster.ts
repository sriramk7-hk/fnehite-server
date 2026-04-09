import DB from "../../utils/db";
import { DEFAULT_ISD, BELONGS_TO } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const PhoneNumberMasterSchema = new mongoose.Schema({
    phoneNumberMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    phoneNumber: { type: String, required: true },
    isd: { type: String, required: true, default: DEFAULT_ISD },
    isVerified: { type: Boolean, required: false, default: false },
    isPrimary: { type: Boolean, required: false, default: false },
    belongsTo: { type: String, required: false, enum: Object.values(BELONGS_TO) },
}, { timestamps: true })

const phoneNumberMasterModal = mongoose.model('phonenumber', PhoneNumberMasterSchema);
export default phoneNumberMasterModal;

export const createPhoneNumberMaster = async (phoneNumberMasterObj: Record<string, any>) => {
    let phoneNumberMaster = await phoneNumberMasterModal.create(phoneNumberMasterObj)
    return phoneNumberMaster;
}

export const getPhoneNumberMasterByPhoneNumber = async (phoneNumber: string) => {
    let phoneNumberMaster = await phoneNumberMasterModal.findOne({ phoneNumber })
    return phoneNumberMaster
}

export const getPhoneNumberMasterById = async (id: string) => {
    let IdObj = DB.getObjectId(id);
    let phoneNumberMaster = await phoneNumberMasterModal.findOne({ _id: IdObj })
    return phoneNumberMaster
}

export const getAllPhoneNumbers = async () => {
    let phoneNumberMasters = await phoneNumberMasterModal.find()
    return phoneNumberMasters
}

export const getOnePhoneNumberMasterByInvestorProfileId = async (investorProfileId: string) => {
    let IdObj = DB.getObjectId(investorProfileId);
    let phoneNumberMaster = await phoneNumberMasterModal.findOne({ investorProfileId: IdObj })
    return phoneNumberMaster
}

export const getPhoneNumberMasterByInvestorProfileId = async (investorProfileId: string) => {
    let IdObj = DB.getObjectId(investorProfileId);
    let phoneNumberMasters = await phoneNumberMasterModal.find({ investorProfileId: IdObj })
    return phoneNumberMasters
}

export const deletePhoneById = async (phoneId: string) => {
    return await phoneNumberMasterModal.findByIdAndDelete(phoneId);
}

export const setPrimaryPhoneById = async (investorProfileId: string, phoneId: string) => {
    await phoneNumberMasterModal.updateMany(
        { investorProfileId: DB.getObjectId(investorProfileId) },
        { $set: { isPrimary: false } }
    );
    await phoneNumberMasterModal.findByIdAndUpdate(phoneId, { $set: { isPrimary: true } });
}