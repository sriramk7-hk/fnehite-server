import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createGoal, getGoalsByInvestorId, getActiveGoalsByInvestorId, getAchievedGoalsByInvestorId, updateGoalById, getGoalById } from "../models/investormasters/goalmaster";
import { assignGoalToOrders, unassignOrdersFromGoal, getOrdersByGoalIds, getOrdersLinkedWithGoals } from "../models/transactionmasters/ordermaster";
import { TransformGoalsOrders } from "../logic/orders";
import { finalizeGoalSnapshot } from "../logic/goals";
import { GOAL_STATUS } from "../enums/investormasters";
import { getInvestorProfilesByClientId } from "../models/investormasters/investorprofilemaster";
import { getInvestmentAccountsByInvestorProfileIds } from "../models/investormasters/investmentaccountmaster";
import { getSchemeWiseReportsByMFInvestmentAccountIds } from "../models/investormasters/report";
import { getFundsByIds } from "../models/mutualfundsmaster";
import { ORDER_STATUS } from "../enums/transaction";
import { resolveProfileImageKeys } from "../utils/media";

const CreateGoal = async (req: express.Request, res: express.Response, next: express.NextFunction) => {

    const {
        investorId,
        goalName,
        goalCategory,
        targetAmount,
        targetDate,
        existingSavings,
        expectedInflation,
        expectedReturn,
    } = req.body as any;

    const goalPayload: Record<string, any> = { investorId, goalName, goalCategory, targetAmount, targetDate };
    if (existingSavings !== undefined) goalPayload.existingSavings = Number(existingSavings) || 0;
    if (expectedInflation !== undefined) goalPayload.expectedInflation = Number(expectedInflation);
    if (expectedReturn !== undefined) goalPayload.expectedReturn = Number(expectedReturn);

    const goal = await createGoal(goalPayload);

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal })
}

const GetTotalGoalsForInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    // Only count non-achieved (active) goals in the overview
    let goals = await getActiveGoalsByInvestorId(investorId)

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

    // Exclude achieved goals — they appear in a separate tab
    let goals = await getActiveGoalsByInvestorId(investorId)
    let orders = await getOrdersLinkedWithGoals(goals.map(g => String(g._id)))

    let transformedGoals = TransformGoalsOrders(goals, orders)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goals: transformedGoals })
}

const GetAchievedGoals = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    let goals = await getAchievedGoalsByInvestorId(investorId)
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

const UpdateGoalTargetDate = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const goalId = req.params.goalid as string;
    const { targetDate } = req.body;

    if (!goalId || !targetDate) {
        return next(new AppError('Goal ID and new Target Date are universally required.', HttpStatus.BAD_REQUEST));
    }

    try {
        const updatedGoal = await updateGoalById(goalId, { targetDate: new Date(targetDate), isOverdue: false });

        if (!updatedGoal) {
            return next(new AppError("Could not find requested goal", HttpStatus.NOT_FOUND));
        }

        const orders = await getOrdersByGoalIds([goalId]);
        const transformedGoals = TransformGoalsOrders([updatedGoal], orders);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal: transformedGoals[0] });
    } catch (error: any) {
        return next(new AppError(error.message || 'Failed to update goal target date.', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CancelGoal = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const goalId = req.params.goalid as string;

    if (!goalId) {
        return next(new AppError('Goal ID is required.', HttpStatus.BAD_REQUEST));
    }

    try {
        let goal = await getGoalById(goalId);
        if (!goal) {
            return next(new AppError("Could not find requested goal", HttpStatus.NOT_FOUND));
        }

        // Finalize snapshot with CANCELLED status
        await finalizeGoalSnapshot(goal, GOAL_STATUS.CANCELLED, new Date());

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, goal });
    } catch (error: any) {
        return next(new AppError(error.message || 'Failed to cancel goal.', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const GetFamilyGoalsOverview = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        let { clientId } = req.user as any;

        let investors = await getInvestorProfilesByClientId(clientId);
        let investorIds = investors.map((val: any) => val._id);

        let allGoals = [];
        for (const invId of investorIds) {
            const goals = await getActiveGoalsByInvestorId(String(invId));
            allGoals.push(...goals);
        }

        let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds(investorIds.map(String));
        let schemeReports = await getSchemeWiseReportsByMFInvestmentAccountIds(investmountAccounts.map((val: any) => String(val._id)));

        let totalGoals = allGoals.length;
        let totalTarget = allGoals.reduce((acc, goal) => acc + goal.targetAmount, 0);
        let totalInvested = allGoals.reduce((acc, goal) => acc + (goal.currentAmount || 0), 0);

        let orders = await getOrdersLinkedWithGoals(allGoals.map(g => String(g._id)));

        let fundInvestments: Record<string, number> = {};
        for (let order of orders) {
            if (order.status === 'successful' || order.status === 'confirmed' || !!order.transactionPlanStatus) {
                let item = order.items?.[0];
                if (item && item.fundId) {
                    let fundId = String((item.fundId as any)?._id || item.fundId);
                    let amount = parseFloat(String(item.amount || order.totalAmount || 0));
                    fundInvestments[fundId] = (fundInvestments[fundId] || 0) + amount;
                }
            }
        }

        let fundIds = Object.keys(fundInvestments);
        let funds = await getFundsByIds(fundIds);
        let isinToFundInvested: Record<string, number> = {};
        for (let fund of funds) {
            if (fund.isin) {
                let _fI = fundInvestments[String(fund?._id)] ?? 0
                isinToFundInvested[fund.isin] = (isinToFundInvested[fund.isin] || 0) + _fI;
            }
        }

        let totalCurrentValue = 0;
        let weightedReturnsSum = 0;

        for (let report of schemeReports) {
            for (let schemeRet of report.schemeWiseReturns) {
                if (schemeRet.isin && isinToFundInvested[schemeRet.isin]) {
                    let returnPercent = schemeRet.absoluteReturn || 0;
                    let amountInGoal = isinToFundInvested[schemeRet.isin] ?? 0;

                    let cvForGoal = amountInGoal * (1 + (returnPercent / 100));
                    totalCurrentValue += cvForGoal;
                    weightedReturnsSum += returnPercent * amountInGoal;
                }
            }
        }

        if (totalCurrentValue === 0 && totalInvested > 0) {
            totalCurrentValue = totalInvested;
        }

        let yoyChange = totalInvested > 0 ? (weightedReturnsSum / totalInvested) : 0;

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            overview: {
                totalGoals,
                totalTargetAmount: totalTarget,
                totalInvested,
                totalCurrentValue,
                yoyChangePercent: yoyChange
            }
        });
    } catch (e: any) {
        next(new AppError(e.message, HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const GetInvestorsWithGoalsSummary = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        let { clientId } = req.user as any;

        let investors = await getInvestorProfilesByClientId(clientId);
        let profileImageMap = await resolveProfileImageKeys(investors.map((i: any) => i.userInfo?.profileImage));
        let investorSummary = [];

        for (let investor of investors) {
            let invId = String(investor._id);
            const goals = await getActiveGoalsByInvestorId(invId);

            let totalGoals = goals.length;
            let totalTarget = goals.reduce((acc, goal) => acc + goal.targetAmount, 0);
            let totalInvested = goals.reduce((acc, goal) => acc + (goal.currentAmount || 0), 0);

            let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds([invId]);
            let schemeReports = await getSchemeWiseReportsByMFInvestmentAccountIds(investmountAccounts.map((val: any) => String(val._id)));

            let orders = await getOrdersLinkedWithGoals(goals.map(g => String(g._id)));

            let fundInvestments: Record<string, number> = {};
            for (let order of orders) {
                if (order.status === ORDER_STATUS.SUCCESSFUL || order.status === ORDER_STATUS.CONFIRMED || !!order.transactionPlanStatus) {
                    let item = order.items?.[0];
                    if (item && item.fundId) {
                        let fundId = String((item.fundId as any)?._id || item.fundId);
                        let amount = parseFloat(String(item.amount || order.totalAmount || 0));
                        fundInvestments[fundId] = (fundInvestments[fundId] || 0) + amount;
                    }
                }
            }

            let fundIds = Object.keys(fundInvestments);
            let funds = await getFundsByIds(fundIds);
            let isinToFundInvested: Record<string, number> = {};
            for (let fund of funds) {
                if (fund.isin) {
                    let _fI = fundInvestments[String(fund?._id)] ?? 0
                    isinToFundInvested[fund.isin] = (isinToFundInvested[fund.isin] || 0) + _fI;
                }
            }

            let totalCurrentValue = 0;

            for (let report of schemeReports) {
                for (let schemeRet of report.schemeWiseReturns) {
                    if (schemeRet.isin && isinToFundInvested[schemeRet.isin]) {
                        let returnPercent = schemeRet.absoluteReturn || 0;
                        let amountInGoal = isinToFundInvested[schemeRet.isin] || 0;

                        let cvForGoal = amountInGoal * (1 + (returnPercent / 100));
                        totalCurrentValue += cvForGoal;
                    }
                }
            }

            if (totalCurrentValue === 0 && totalInvested > 0) {
                totalCurrentValue = totalInvested;
            }

            let progress = totalTarget > 0 ? (totalCurrentValue / totalTarget) * 100 : 0;
            if (progress > 100) progress = 100;

            let insight = totalGoals > 0 ? `Active along ${totalGoals} goal${totalGoals > 1 ? 's' : ''}.` : "No active goals.";

            investorSummary.push({
                investorId: invId,
                name: (investor as any).name,
                profileImage: profileImageMap.get((investor as any).userInfo?.profileImage),
                totalGoals,
                totalInvested,
                totalCurrentValue,
                progress,
                insight
            });
        }

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            investors: investorSummary
        });
    } catch (e: any) {
        next(new AppError(e.message, HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

export { CreateGoal, GetGoals, GetGoalById, UpdateGoalOrders, GetTotalGoalsForInvestor, UpdateGoalTargetDate, GetAchievedGoals, CancelGoal, GetFamilyGoalsOverview, GetInvestorsWithGoalsSummary }