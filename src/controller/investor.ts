import express from "express"
import * as AuthType from "../types/auth"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getInvestorProfilesByClientId } from "../models/investormasters/investorprofilemaster";
import { TransformUsersToInvestorProfiles } from "../logic/investors";
import { getTotalInvestmentByInvestorIds } from "../models/investormasters/holdingsmaster";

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
    let stats = {
        totalInvestors: investors.length, totalInvestments: investments?.totalInvested,
        change: 0, percentChange: 0
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, stats } )
}

export { GetInvestors, GetStats }