import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { SyncFundSchemeCategoryWiseAumSummary, SyncInvestmentAccountReturns, SyncSchemeWiseReturns } from "../utils/investment/reports";

const FetchAndSyncInvestmentAccountReturns = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorProfileId = req.params.investorId as string;

    if (!investorProfileId) {
        return next(new AppError('Investor profile ID is required', HttpStatus.BAD_REQUEST));
    }

    try {
        const investaccountGains = await SyncInvestmentAccountReturns(investorProfileId);

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: investaccountGains
        });
    } catch (error: any) {
        return next(new AppError(error.message || 'Failed to sync investment account returns', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const FetchAndSyncSchemeWiseReturns = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorProfileId = req.params.investorId as string;
    const tradedOnTo = req.query.tradedOnTo as string | undefined;

    if (!investorProfileId) {
        return next(new AppError('Investor profile ID is required', HttpStatus.BAD_REQUEST));
    }

    try {
        const schemeWiseReturns = await SyncSchemeWiseReturns(investorProfileId, tradedOnTo);

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: schemeWiseReturns
        });
    } catch (error: any) {
        return next(new AppError(error.message || 'Failed to sync scheme wise returns', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const FetchAndSyncFundSchemeCategoryWiseAumSummary = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const partner = req.query.partner as string || undefined;
    const tradedOnFrom = req.query.tradedOnFrom as string | undefined;
    const tradedOnTo = req.query.tradedOnTo as string | undefined;

    try {
        const fundSchemeWiseAum = await SyncFundSchemeCategoryWiseAumSummary(partner, tradedOnFrom, tradedOnTo);

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: fundSchemeWiseAum
        });
    } catch (error: any) {
        return next(new AppError(error.message || 'Failed to sync AUM summary', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

export { FetchAndSyncInvestmentAccountReturns, FetchAndSyncSchemeWiseReturns, FetchAndSyncFundSchemeCategoryWiseAumSummary };
