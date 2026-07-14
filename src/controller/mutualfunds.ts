import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getBundleMutualFunds, getIndividualMutualFunds, getPaginatedIndividualMutualFunds } from "../models/mutualfundsmaster";
import { TransformRawBundledMutualFundsData, TransformIndividualMutualFundData } from "../logic/mutualfunds";


const GetIndividualMutualFunds = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let funds = await getIndividualMutualFunds();

    let transformedFunds = await TransformIndividualMutualFundData(funds);

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, funds: transformedFunds })
}

const GetPaginatedIndividualMutualFunds = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const rawLimit = parseInt(String(req.query.limit || '20'), 10) || 20;
    const limit = Math.min(100, Math.max(1, rawLimit));
    const search = req.query.search ? String(req.query.search) : undefined;
    const subCategory = req.query.subCategory ? String(req.query.subCategory) : undefined;
    const sortByRaw = req.query.sortBy ? String(req.query.sortBy) : 'name';
    const sortDirRaw = req.query.sortDir ? String(req.query.sortDir) : 'asc';
    const sortBy: 'name' = sortByRaw === 'name' ? 'name' : 'name';
    const sortDir: 'asc' | 'desc' = sortDirRaw === 'desc' ? 'desc' : 'asc';

    const paginationParams: {
        page: number;
        limit: number;
        sortBy: 'name';
        sortDir: 'asc' | 'desc';
        search?: string;
        subCategory?: string;
    } = { page, limit, sortBy, sortDir };
    if (search !== undefined) paginationParams.search = search;
    if (subCategory !== undefined) paginationParams.subCategory = subCategory;

    const { funds, total, hasMore } = await getPaginatedIndividualMutualFunds(paginationParams);

    const transformedFunds = await TransformIndividualMutualFundData(funds);

    res.status(HttpStatus.OK).send({
        message: constants.SUCCESS,
        funds: transformedFunds,
        total,
        hasMore,
        page,
        limit,
    });
}

const GetBundleMutualFunds = async (req: express.Request, res: express.Response, next: express.NextFunction) => {

    let funds = await getBundleMutualFunds();

    let transformedFunds = TransformRawBundledMutualFundsData(funds);

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, funds: transformedFunds })
}


export { GetIndividualMutualFunds, GetPaginatedIndividualMutualFunds, GetBundleMutualFunds }