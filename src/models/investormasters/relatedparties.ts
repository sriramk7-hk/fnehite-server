import DB from "../../utils/db";
import { RELATIONSHIP } from "../../enums/investormasters";
import constants from "../../constants";
import { z } from "zod";

const mongoose = DB.getInstance();

const RelatedPartiesSchema = new mongoose.Schema({
    relatedPartyId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    relationship: { type: String, required: true, enum: Object.values(RELATIONSHIP) },
    dateOfBirth: { type: Date, required: false },
    pan: { type: String, required: false },
    guardianName: { type: String, required: false },
    guardianPan: { type: String, required: false },
    email: { type: String, required: false },
    mobileNumber: { type: String, required: false },
    idType: { type: String, required: false },
    addressSameAsSelf: { type: Boolean, required: false, default: true },
    isMinor: { type: Boolean, required: false, default: false },
    isActive: { type: Boolean, required: false, default: true }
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

export const getRelatedPartiesByInvestorProfile = async (investorProfileIdDb: string) => {
    const objId = DB.getObjectId(investorProfileIdDb);
    return await relatedPartiesModal.find({ investorProfileId: objId }).sort({ createdAt: 1 });
}

export const updateRelatedPartyById = async (id: string, updateObj: Record<string, any>) => {
    const objId = DB.getObjectId(id);
    return await relatedPartiesModal.findOneAndUpdate({ _id: objId }, { $set: updateObj }, { new: true });
}

const relationshipValues = Object.values(RELATIONSHIP) as [string, ...string[]];

export const CreateNomineeValidateSchema = z.object({
    body: z.object({
        memberId: z.string().min(1, 'Please provide a valid member id.'),
        name: z.string().min(2, 'Please provide a valid nominee name.'),
        relationship: z.enum(relationshipValues, { message: 'Please provide a valid relationship.' }),
        dateOfBirth: z.string().min(10, 'Please provide a valid date of birth.'),
        pan: z.string().length(10, 'Please provide a valid PAN.').optional(),
        email: z.string().email('Please provide a valid email.').optional().or(z.literal('')),
        mobileNumber: z.string().min(10, 'Please provide a valid mobile number.').optional().or(z.literal('')),
        idType: z.string().optional(),
        addressSameAsSelf: z.boolean().optional(),
        guardianName: z.string().min(2, 'Please provide a valid guardian name.').optional(),
        guardianPan: z.string().length(10, 'Please provide a valid guardian PAN.').optional(),
        slot: z.number().int().min(1).max(3),
        allocationPercentage: z.number().min(1).max(100),
    }),
    query: z.object({}).optional(),
    params: z.object({}).optional(),
});

export const UpdateNomineeValidateSchema = z.object({
    body: z.object({
        slot: z.number().int().min(1).max(3).optional(),
        allocationPercentage: z.number().min(1).max(100).optional(),
        email: z.string().email('Please provide a valid email.').optional(),
        mobileNumber: z.string().min(10, 'Please provide a valid mobile number.').optional(),
    }),
    query: z.object({}).optional(),
    params: z.object({ id: z.string().min(1, 'Please provide a valid nominee id.') }),
});
