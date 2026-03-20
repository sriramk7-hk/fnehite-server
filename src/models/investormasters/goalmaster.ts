import DB from "../../utils/db";
import constants from "../../constants";
import { GOAL_STATUS } from "../../enums/investormasters";
import { getOrdersByGoalIds } from "../transactionmasters/ordermaster";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const GoalMasterSchema = new mongoose.Schema({
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, index: true },
    goalName: { type: String, required: true },
    goalCategory: { type: String, required: true },
    goalStatus: { type: String, enum: Object.values(GOAL_STATUS), default: GOAL_STATUS.ACTIVE },
    targetAmount: { type: Number, required: true },
    currentAmount: { type: Number, default: 0 },
    targetDate: { type: Date, required: true },
    completionDate: { type: Date },
    cancelledDate: { type: Date },

}, { timestamps: true })

const goalMasterModel = mongoose.model(constants.RELATIONAL_DB_NAMES.GOALS, GoalMasterSchema);
export default goalMasterModel;

export const createGoal = async (goalObj: Record<string, any>) => {
    return await goalMasterModel.create(goalObj);
}

export const updateGoalById = async (id: string, updateObj: Record<string, any>) => {
    const idObj = DB.getObjectId(id);
    return await goalMasterModel.findOneAndUpdate({ _id: idObj }, updateObj, { new: true });
}

export const getGoalsByInvestorId = async (investorId: string) => {
    const investorIdObj = DB.getObjectId(investorId);
    return await goalMasterModel.find({ investorId: investorIdObj });
}

export const getOrdersForGoal = async (goalId: string) => {
    const orders = await getOrdersByGoalIds([goalId]);
    return orders;
}