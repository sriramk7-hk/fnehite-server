import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { TransformRawTransactions } from "../logic/transactions";
import { getTransactionsByInvestorId } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";

const GetTransactionsInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    const rawTransactions = await getTransactionsByInvestorId(investorId)

    const transformedTransactions = TransformRawTransactions(rawTransactions);

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, transactions: transformedTransactions })
}

const GetTransactionsByFund = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string;
    const isin = req.params.isin as string;

    if (!investorId || !isin) {
        return next(new AppError('Missing investorId or isin', HttpStatus.BAD_REQUEST));
    }

    const fund = await getFundByISIN(isin);
    if (!fund) {
        return next(new AppError('Fund not found', HttpStatus.NOT_FOUND));
    }

    const rawTransactions = await getTransactionsByInvestorId(investorId, String(fund._id));
    const transformedTransactions = TransformRawTransactions(rawTransactions);

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, transactions: transformedTransactions });
}

export { GetTransactionsInvestor, GetTransactionsByFund }