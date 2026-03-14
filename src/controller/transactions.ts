import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { TransformRawTransactions } from "../logic/transactions";
import { getTransactionsByInvestorId } from "../models/transactionmasters/transactionmaster";

const GetTransactionsInvestor = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorid as string

    const rawTransactions = await getTransactionsByInvestorId(investorId)

    const transformedTransactions = TransformRawTransactions(rawTransactions);

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, transactions: transformedTransactions })
}

export { GetTransactionsInvestor }