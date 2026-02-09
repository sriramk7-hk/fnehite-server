import DB from "../../utils/db";
import { DEFAULT_ISD, BELONGS_TO } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const PhoneNumberMasterSchema = new mongoose.Schema({
    phoneNumberMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    isd: { type: String, required: true, default: DEFAULT_ISD },
    isVerified: { type: Boolean, required: false, default: false },
    belongsTo: { type: String, required: false, enum: Object.values(BELONGS_TO) },
}, { timestamps: true })

const phoneNumberMasterModal = mongoose.model('phonenumber', PhoneNumberMasterSchema);
export default phoneNumberMasterModal;