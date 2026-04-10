import DB from "../utils/db";
import constants from "../constants";
import paginate from "mongoose-paginate-v2"

const mongoose = DB.getInstance();
const ObjectId = mongoose.Schema.Types.ObjectId;

const MemorySchema = new mongoose.Schema({
    userId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.USERS, required: true, index: true },
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, required: true, index: true },
    goalId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.GOALS, index: true },
    title: { type: String, required: true },
    description: { type: String },
    attachments: [{ type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.MEDIA }],
    memoryDate: { type: Date, default: Date.now, index: true },
}, { timestamps: true })

MemorySchema.plugin(paginate)

const MemoryModal = mongoose.model(constants.RELATIONAL_DB_NAMES.MEMORIES, MemorySchema);

export default MemoryModal

export const createMemory = async (memory: Record<string, any>) => {
    return await MemoryModal.create(memory);
}

export const getMemoriesByInvestorId = async (investorId: string) => {
    const investorIdObj = DB.getObjectId(investorId);
    return await MemoryModal.find({ investorId: investorIdObj }).populate('attachments').sort({ memoryDate: -1 });
}

export const getMemoriesByGoalId = async (goalId: string) => {
    const goalIdObj = DB.getObjectId(goalId);
    return await MemoryModal.find({ goalId: goalIdObj }).populate('attachments').sort({ memoryDate: -1 });
}

export const deleteMemory = async (_id: string) => {
    return await MemoryModal.findByIdAndDelete(_id);
}

export const getMemoryCount = async (investorIds: string[]) => {
    return await MemoryModal.countDocuments({ investorId: { $in: investorIds } });
}

export const getRecentMemories = async (investorIds: string[]) => {
    return await MemoryModal.find({ investorId: { $in: investorIds } })
        .populate('attachments')
        .populate('goalId')
        .sort({ memoryDate: -1 })
        .limit(2)
}
