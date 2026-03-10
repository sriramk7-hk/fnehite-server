import express from "express"
import * as AuthType from "../types/auth"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getInvestorProfiles } from "../models/investormasters/investorprofilemaster";
import { TransformUsersToInvestorProfiles } from "../logic/investors";

const GetInvestors = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { userInfoId: parentId } = req.user as AuthType.UserType;

    let investors = await getInvestorProfiles(parentId)

    console.log("Raw investors data:", investors);

    investors = await TransformUsersToInvestorProfiles(investors)

    console.log("Transformed investors data:", investors);

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, investors })
}

export { GetInvestors }