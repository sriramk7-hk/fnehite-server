import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getHoldingsByInvestorId } from "../models/investormasters/holdingsmaster";
import { TransformRawHoldings } from "../logic/holdings";

const GetHoldingsInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    let rawHoldings = await getHoldingsByInvestorId(investorId)

    let transformedHoldings = await TransformRawHoldings(rawHoldings, investorId)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, holdings: transformedHoldings })
}

export { GetHoldingsInvestor }