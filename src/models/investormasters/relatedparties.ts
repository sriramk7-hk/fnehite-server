import DB from "../../utils/db";
import { RELATIONSHIP } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const RelatedPartiesSchema = new mongoose.Schema({
    relatedPartyId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    relationship: { type: String, required: true, enum: Object.values(RELATIONSHIP) },
    dateOfBirth: { type: String, required: false },
    pan: { type: String, required: false },
    guardianName: { type: String, required: false },
    gaurdianPan: { type: String, required: false }
}, { timestamps: true })

const relatedPartiesModal = mongoose.model('relatedparties', RelatedPartiesSchema);
export default relatedPartiesModal;