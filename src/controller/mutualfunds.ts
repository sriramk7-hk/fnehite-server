import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getBundleMutualFunds, getIndividualMutualFunds } from "../models/mutualfundsmaster";
import { TransformRawBundledMutualFundsData, TransformIndividualMutualFundData } from "../logic/mutualfunds";


const GetIndividualMutualFunds = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let funds = await getIndividualMutualFunds();

    let transformedFunds = await TransformIndividualMutualFundData(funds);

    console.log("TRANS", transformedFunds)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, funds: transformedFunds })
}

const GetBundleMutualFunds = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    
    let funds = await getBundleMutualFunds();

    let transformedFunds = TransformRawBundledMutualFundsData(funds);

    console.log("Tran   sformed Bundle Funds: ", transformedFunds)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, funds: transformedFunds })
}


export { GetIndividualMutualFunds, GetBundleMutualFunds }