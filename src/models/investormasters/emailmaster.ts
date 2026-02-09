import DB from "../../utils/db";
import { BELONGS_TO } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const EmailMasterSchema = new mongoose.Schema({
    emailMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: String, required: true },
    email: { type: String, required: true },
    isVerified: { type: Boolean, required: false, default: false },
    belongsTo: { type: String, required: false, enum: Object.values(BELONGS_TO) },
}, { timestamps: true })

const emailMasterModal = mongoose.model('email', EmailMasterSchema);
export default emailMasterModal;