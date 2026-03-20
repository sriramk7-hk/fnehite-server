import express from "express"
import { createMandate, getMandatesByInvestorId, getMandateById, updateMandate } from "../models/transactionmasters/mandatemaster"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { MANDATE_STATUS } from "../enums/transaction";
import { TransformRawMandateData } from "../logic/investors";
import { generateMandateDatesBasedOnYear } from "../utils/transactions/mandate";
import { createMandateMaster, authorizeMandate } from "../utils/transactions/mandate";
import { MANDATE_TYPE } from "../enums/transaction";
import { getBankAccountById } from "../models/investormasters/bankaccountmaster";
import fintechPrimitives from "../constants/fintech-primitives";
import { createWebhook } from "../utils/events/webooks";
import { MANDATE_EVENTS } from "../webhooks/mandate";

// Create Mandate
const CreateMandate = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {

        let { investorId, mandateName, bankAccountId, maxAmount } = req.body;

        if (!investorId || !bankAccountId || !mandateName || !maxAmount) {
            next(new AppError("Please provide all required fields", HttpStatus.BAD_REQUEST));
            return;
        }

        const { startDate, endDate } = generateMandateDatesBasedOnYear()
        const mandate = await createMandate({
            investorId, mandateName, bankAccountId, maxAmount,
            startDate, endDate
        });

        let bankAccount = await getBankAccountById(bankAccountId);
        if (!bankAccount) {
            next(new AppError("Invalid bank account", HttpStatus.BAD_REQUEST));
            return;
        }

        let respData = await createMandateMaster({
            mandate_type: MANDATE_TYPE.E_MANDATE,
			bank_account_id: bankAccount?.oldBankAccountMasterId,
			mandate_limit: maxAmount,
			provider_name: fintechPrimitives.MANDATE_THIRD_PARTY_PROVIDER,
        })

        console.log("Create Mandate Response from Fintech Primitives:", respData);

        if (respData && respData.id) {
            await updateMandate(String(mandate._id), { mandateReferenceId: respData.mandate_ref, mandateOldReferenceId: respData.id });
        }
        
        let mandateObj = TransformRawMandateData(mandate);
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, mandate: mandateObj });
    } catch (err) {
        console.log("Error creating mandate:", err);
        next(new AppError("Failed to create mandate", HttpStatus.BAD_REQUEST));
    }
}

// Get All Mandates by InvestorId
const GetMandatesByInvestorId = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const investorId = req.params.investorId as string;
    if (!investorId) {
        next(new AppError("Please provide valid investor id", HttpStatus.BAD_REQUEST));
        return;
    }
    try {
        const mandates = await getMandatesByInvestorId(investorId);
        const transformedMandates = mandates.map((mandate: any) => TransformRawMandateData(mandate));
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, mandates: transformedMandates });
    } catch (err) {
        next(new AppError("Failed to fetch mandates", HttpStatus.BAD_REQUEST));
    }
}

// Get Mandate by Id
const GetMandateById = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const _id = req.params.mandateId as string;
    if (!_id) {
        next(new AppError("Please provide valid mandate id", HttpStatus.BAD_REQUEST));
        return;
    }
    try {
        const mandate = await getMandateById(_id);
        const transformedMandate = TransformRawMandateData(mandate);
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, mandate: transformedMandate });
    } catch (err) {
        next(new AppError("Failed to fetch mandate", HttpStatus.BAD_REQUEST));
    }
}

const AuthorizeMandate = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { mandateId } = req.body as any;

    console.log("AuthorizeMandate called with mandateId:", mandateId, req.body);
    if (!mandateId) {
        next(new AppError("Please provide valid mandate id", HttpStatus.BAD_REQUEST));
        return;
    }
    try {

        let mandate = await getMandateById(mandateId);

        let respData = await authorizeMandate({
            mandate_id: mandate?.mandateOldReferenceId,
            payment_postback_url: fintechPrimitives.POST_BACK_URLS.MANDATE_SUCCESS
        })

        if (respData && respData.token_url) {
            await createWebhook(fintechPrimitives.WEBHOOKS_URLS.MANDATE, MANDATE_EVENTS.MANDATE_APPROVED);
            res.status(HttpStatus.OK).send({ message: constants.SUCCESS, authorizationUrl: respData.token_url });
            return;
        }

        next(new AppError("Failed to authorize mandate", HttpStatus.BAD_REQUEST));
    } catch (err) {
        next(new AppError("Failed to authorize mandate", HttpStatus.BAD_REQUEST));
    }
}

const CancelMandate = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const _id = req.params.mandateId as string;
    if (!_id) {
        next(new AppError("Please provide valid mandate id", HttpStatus.BAD_REQUEST));
        return;
    }
    try {

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (err) {
        next(new AppError("Failed to cancel mandate", HttpStatus.BAD_REQUEST));
    }
}

export { CreateMandate, GetMandatesByInvestorId, GetMandateById, AuthorizeMandate, CancelMandate }
