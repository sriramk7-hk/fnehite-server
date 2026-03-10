import DB from "../../utils/db";

const mongoose = DB.getInstance();

const DematAccountMasterSchema = new mongoose.Schema({
    dematAccountMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    depositoryParticipantName: { type: String, required: false },
    depositoryParticipantId: { type: String, required: true },
    beneficiaryOwnerName: { type: String, required: false },
    dematAccountNumber: { type: String, required: true },
    isVerified: { type: Boolean, required: false, default: false },
}, { timestamps: true })

const dematAccountMasterModal = mongoose.model('demataccount', DematAccountMasterSchema);
export default dematAccountMasterModal;