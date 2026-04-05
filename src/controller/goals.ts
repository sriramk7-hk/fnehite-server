import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createGoal, getGoalsByInvestorId, updateGoalById, getGoalById } from "../models/investormasters/goalmaster";
import { assignGoalToOrders, unassignOrdersFromGoal, getOrdersByGoalIds, getOrdersLinkedWithGoals } from "../models/transactionmasters/ordermaster";
import { TransformGoalsOrders } from "../logic/orders";

const CreateGoal = async (req: express.Request, res: express.Response, next: express.NextFunction) => {

    const { investorId, goalName, goalCategory, targetAmount, targetDate, orderIds } = req.body as any;

    let goal = await createGoal({ investorId, goalName, goalCategory, targetAmount, targetDate });

    if (orderIds && orderIds.length > 0) {
        await assignGoalToOrders(orderIds, String(goal._id));
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal })
}

const GetTotalGoalsForInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    let goals = await getGoalsByInvestorId(investorId)

    let totalGoalAmount = goals.reduce((acc, goal) => acc + goal.targetAmount, 0)
    let totalSavedAmount = goals.reduce((acc, goal) => acc + goal.currentAmount, 0)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, totalGoals: goals.length, totalGoalAmount, totalSavedAmount })
}

const GetGoalById = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const goalId = req.params.goalid as string

    let goal = await getGoalById(goalId)
    let orders = await getOrdersByGoalIds([goalId])

    let transformedGoals = TransformGoalsOrders([goal], orders)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal: transformedGoals[0] })
}

const GetGoals = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    let goals = await getGoalsByInvestorId(investorId)
    let orders = await getOrdersLinkedWithGoals(goals.map(g => String(g._id)))

    let transformedGoals = TransformGoalsOrders(goals, orders)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goals: transformedGoals })
}

const UpdateGoalOrders = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const goalId = req.params.goalid as string;
    const { linkOrderIds, unlinkOrderIds } = req.body as any;

    if (!goalId) {
        return next(new AppError('Goal ID is required', HttpStatus.BAD_REQUEST));
    }

    try {
        if (unlinkOrderIds && unlinkOrderIds.length > 0) {
            await unassignOrdersFromGoal(unlinkOrderIds, goalId);
        }

        if (linkOrderIds && linkOrderIds.length > 0) {
            await assignGoalToOrders(linkOrderIds, goalId);
        }

        const goal = await getGoalById(goalId);
        const orders = await getOrdersByGoalIds([goalId]);
        const transformedGoals = TransformGoalsOrders([goal], orders);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal: transformedGoals[0] });
    } catch (error: any) {
        return next(new AppError(error.message || 'Failed to update goal assignments', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

export { CreateGoal, GetGoals, GetGoalById, UpdateGoalOrders, GetTotalGoalsForInvestor }