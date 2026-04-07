import DB from "../../utils/db";
import { RELATIONSHIP } from "../../enums/investormasters";
import constants from "../../constants";

const mongoose = DB.getInstance();

const RelatedPartiesSchema = new mongoose.Schema({
    relatedPartyId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    relationship: { type: String, required: true, enum: Object.values(RELATIONSHIP) },
    dateOfBirth: { type: Date, required: false },
    pan: { type: String, required: false },
    guardianName: { type: String, required: false },
    guardianPan: { type: String, required: false }
}, { timestamps: true })

const relatedPartiesModal = mongoose.model(constants.RELATIONAL_DB_NAMES.RELATED_PARTIES, RelatedPartiesSchema);
export default relatedPartiesModal;

export const createRelatedPartiesMaster = async (payload: any) => {
    return await relatedPartiesModal.create(payload);
}

export const getRelatedPartyById = async (id: string) => {
    const objId = DB.getObjectId(id);
    return await relatedPartiesModal.findOne({ _id: objId });
}