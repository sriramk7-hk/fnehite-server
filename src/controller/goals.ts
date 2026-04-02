import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createGoal, getGoalsByInvestorId, updateGoalById, getGoalById } from "../models/investormasters/goalmaster";
import { assignGoalToOrders, getOrdersByGoalIds, getOrdersLinkedWithGoals } from "../models/transactionmasters/ordermaster";
import { TransformGoalsOrders } from "../logic/orders";

const CreateGoal = async (req: express.Request, res: express.Response, next: express.NextFunction) => {

    const { investorId, goalName, goalCategory, targetAmount, targetDate, orderIds } = req.body as any;

    let goal = await createGoal({ investorId, goalName, goalCategory, targetAmount, targetDate });

    if (orderIds && orderIds.length > 0) {
        await assignGoalToOrders(orderIds, String(goal._id));
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal })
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

export { CreateGoal, GetGoals, GetGoalById }