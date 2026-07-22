import express from "express"
import * as AuthType from "../types/auth"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getInvestorProfilesByClientId, getProfileById } from "../models/investormasters/investorprofilemaster";
import { TransformUsersToInvestorProfiles } from "../logic/investors";
import { getInvestmentAccountsByInvestorProfileIds } from "../models/investormasters/investmentaccountmaster";
import { getSchemeWiseReportsByMFInvestmentAccountIds } from "../models/investormasters/report";
import { SyncSchemeWiseReturns } from "../utils/investment/reports";
import { sumSchemeMetrics, weightedXirr } from "../utils/investment/aggregations";
import { CalculateProfileCompletion } from "../logic/investor-logic";

const preWarmSchemeWiseReturns = async (investorIds: string[]) => {
    await Promise.allSettled(
        investorIds.map((id) => SyncSchemeWiseReturns(id))
    );
};

const GetInvestors = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { clientId: clientId } = req.user as AuthType.UserType;

    let investors = await getInvestorProfilesByClientId(clientId)

    await preWarmSchemeWiseReturns(investors.map((val: any) => val._id.toString()))

    investors = await TransformUsersToInvestorProfiles(investors)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, investors })
}

const GetStats = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { clientId: clientId } = req.user as AuthType.UserType;

    let investors = await getInvestorProfilesByClientId(clientId)

    await preWarmSchemeWiseReturns(investors.map((val: any) => val._id.toString()))

    let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds(investors.map((val: any) => val._id))
    let schemeWiseReports = await getSchemeWiseReportsByMFInvestmentAccountIds(investmountAccounts.map((val: any) => val._id))

    let memberStats = investmountAccounts.map((account: any) => {
        let report = schemeWiseReports.find((r: any) => r.mfInvestmentAccountId.toString() === account._id.toString())
        let schemes = report?.schemeWiseReturns || []
        let { investedAmount, currentValue, unrealizedGain } = sumSchemeMetrics(schemes)
        let xirr = weightedXirr(schemes, (s: any) => s?.xirr, (s: any) => s?.currentValue)
        return { investedAmount, currentValue, unrealizedGain, xirr }
    })

    let totalInvestmentAmount = memberStats.reduce((acc, m) => acc + m.investedAmount, 0)
    let totalCurrentValue = memberStats.reduce((acc, m) => acc + m.currentValue, 0)
    let totalUnrealizedGain = memberStats.reduce((acc, m) => acc + m.unrealizedGain, 0)
    let totalAbsoluteReturn = totalInvestmentAmount > 0
        ? (totalUnrealizedGain / totalInvestmentAmount) * 100
        : 0
    let totalXirr = weightedXirr(memberStats, (m) => m.xirr, (m) => m.currentValue)

    let stats = {
        totalInvestors: investors.length,
        totalInvestments: totalInvestmentAmount,
        totalCurrentValue,
        change: totalUnrealizedGain,
        percentChange: totalAbsoluteReturn,
        totalXirr
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, stats })
}


const GetInvestorProfileCompletionStatus = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const _id = req.params.investorId as string
    if (!_id) {
        next(new AppError("Please provide valid member id", HttpStatus.BAD_REQUEST));
        return;
    }

    const investorProfile = await getProfileById(_id);
    let completion = null;
    if (investorProfile) {
        completion = await CalculateProfileCompletion(String(investorProfile._id));
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, completion })
}

export { GetInvestors, GetStats, GetInvestorProfileCompletionStatus }
