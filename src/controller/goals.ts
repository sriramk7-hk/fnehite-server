import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createGoal, getGoalsByInvestorId, updateGoalById } from "../models/investormasters/goalmaster";
import { assignGoalToOrders } from "../models/transactionmasters/ordermaster";

const CreateGoal = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    
    const { investorId, goalName, goalCategory, targetAmount, targetDate, orderIds } = req.body as any;

    let goal = await createGoal({ investorId, goalName, goalCategory, targetAmount, targetDate });

    if (orderIds && orderIds.length > 0) {
        await assignGoalToOrders(orderIds, String(goal._id));
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal })
}

const GetGoals = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    let goals = await getGoalsByInvestorId(investorId)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goals })
}

export { CreateGoal, GetGoals }