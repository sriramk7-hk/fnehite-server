import express from "express"
import * as AuthType from "../types/auth"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getInvestorProfilesByClientId, getProfileById } from "../models/investormasters/investorprofilemaster";
import { TransformUsersToInvestorProfiles } from "../logic/investors";
import { getTotalInvestmentByInvestorIds } from "../models/investormasters/holdingsmaster";
import { getInvestmentAccountsByInvestorProfileIds } from "../models/investormasters/investmentaccountmaster";
import { getInvestmentAccountReportsByMFInvestmentAccountIds } from "../models/investormasters/report";
import { CalculateProfileCompletion } from "../logic/investor-logic";

const GetInvestors = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { clientId: clientId } = req.user as AuthType.UserType;

    let investors = await getInvestorProfilesByClientId(clientId)

    investors = await TransformUsersToInvestorProfiles(investors)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, investors })
}

const GetStats = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { clientId: clientId } = req.user as AuthType.UserType;

    let investors = await getInvestorProfilesByClientId(clientId)
    let investments = await getTotalInvestmentByInvestorIds(investors.map((val: any) => val._id))
    let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds(investors.map((val: any) => val._id))
    let investmentAccountReports = await getInvestmentAccountReportsByMFInvestmentAccountIds(investmountAccounts.map((val: any) => val._id))

    let totalInvestmentAmount = investmentAccountReports.reduce((acc: any, val: any) => acc + val.investaccountGains.investedAmount, 0)
    let totalCurrentValue = investmentAccountReports.reduce((acc: any, val: any) => acc + val.investaccountGains.currentValue, 0)
    let totalUnrealizedGain = investmentAccountReports.reduce((acc: any, val: any) => acc + val.investaccountGains.unrealizedGain, 0)
    let totalAbsoluteReturn = investmentAccountReports.reduce((acc: any, val: any) => acc + val.investaccountGains.absoluteReturn, 0)
    let totalCagr = investmentAccountReports.reduce((acc: any, val: any) => acc + val.investaccountGains.cagr, 0)
    let totalXirr = investmentAccountReports.reduce((acc: any, val: any) => acc + val.investaccountGains.xirr, 0)

    let stats = {
        totalInvestors: investors.length, totalInvestments: totalInvestmentAmount, totalCurrentValue,
        change: totalUnrealizedGain, percentChange: totalAbsoluteReturn, totalXirr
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