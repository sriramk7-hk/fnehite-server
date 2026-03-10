import DB from "../../utils/db";
import { NATURE_OF_ADDRESS } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const AddressMasterSchema = new mongoose.Schema({
    addressMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String, required: false },
    addressLine3: { type: String, required: false },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, required: true },
    postalCode: { type: String, required: true },
    natureOfAddress: { type: String, required: false, enum: Object.values(NATURE_OF_ADDRESS) },
    isVerified: { type: Boolean, required: false, default: false },
}, { timestamps: true })

const addressMasterModal = mongoose.model('address', AddressMasterSchema);
export default addressMasterModal;