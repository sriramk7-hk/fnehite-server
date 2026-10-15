import constants from "../../constants";
import { GOAL_CATEGORIES, GOAL_STATUS } from "../../enums/investormasters";
import DB from "../../utils/db";
import { getOrdersByGoalIds } from "../transactionmasters/ordermaster";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const GoalMasterSchema = new mongoose.Schema({
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, index: true },
    goalName: { type: String, required: true },
    goalCategory: { type: String, required: true, enum: Object.values(GOAL_CATEGORIES) },
    goalStatus: { type: String, enum: Object.values(GOAL_STATUS), default: GOAL_STATUS.ACTIVE },
    targetAmount: { type: Number, required: true },
    currentAmount: { type: Number, default: 0 },
    existingSavings: { type: Number, default: 0 },
    expectedInflation: { type: Number, default: 8 },
    expectedReturn: { type: Number, default: 12 },
    targetDate: { type: Date, required: true },
    startDate: { type: Date },
    completionDate: { type: Date },
    cancelledDate: { type: Date },
    isOverdue: { type: Boolean, default: false },
    appliedPurchaseEffects: { type: [String], default: [] },
    contributions: [
        {
            fundName: { type: String },
            amountContributed: { type: Number }
        }
    ]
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

export const getGoalById = async (id: string) => {
    const idObj = DB.getObjectId(id);
    return await goalMasterModel.findOne({ _id: idObj });
}

export const getGoalsByInvestorId = async (investorId: string) => {
    const investorIdObj = DB.getObjectId(investorId);
    return await goalMasterModel.find({ investorId: investorIdObj });
}

export const getGoalsByInvestorIds = async (investorIds: string[]) => {
    const ids = investorIds.map((id) => DB.getObjectId(id));
    return await goalMasterModel.find({ investorId: { $in: ids } });
}

export const getAchievedGoalsByInvestorIds = async (investorIds: string[]) => {
    const ids = investorIds.map((id) => DB.getObjectId(id));
    return await goalMasterModel.find({
        investorId: { $in: ids },
        goalStatus: GOAL_STATUS.ACHIEVED,
    }).sort({ completionDate: -1 });
}

export const getActiveGoalsByInvestorId = async (investorId: string) => {
    const investorIdObj = DB.getObjectId(investorId);
    return await goalMasterModel.find({ investorId: investorIdObj, goalStatus: { $in: [GOAL_STATUS.ACTIVE] } });
}

export const getAchievedGoalsByInvestorId = async (investorId: string) => {
    const investorIdObj = DB.getObjectId(investorId);
    return await goalMasterModel.find({
        investorId: investorIdObj,
        goalStatus: { $in: [GOAL_STATUS.ACHIEVED, GOAL_STATUS.CANCELLED] }
    }).sort({ completionDate: -1, cancelledDate: -1 });
}

export const getOrdersForGoal = async (goalId: string) => {
    const orders = await getOrdersByGoalIds([goalId]);
    return orders;
}

export const increaseGoalCurrentAmount = async (goalId: string, amount: number) => {
    const goalIdObj = DB.getObjectId(goalId);
    return await goalMasterModel.findOneAndUpdate({ _id: goalIdObj }, { $inc: { currentAmount: amount } }, { new: true });
}

export const decreaseGoalCurrentAmount = async (goalId: string, amount: number) => {
    const goalIdObj = DB.getObjectId(goalId);
    return await goalMasterModel.findOneAndUpdate({ _id: goalIdObj }, { $inc: { currentAmount: -amount } }, { new: true });
}

export const getActiveGoalsPassingDeadline = async (date: Date) => {
    return await goalMasterModel.find({
        goalStatus: GOAL_STATUS.ACTIVE,
        targetDate: { $lte: date }
    });
}