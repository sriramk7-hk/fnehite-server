import express from "express"
import { createMandate, getMandatesByInvestorId, getMandateById, updateMandate } from "../models/transactionmasters/mandatemaster"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { MANDATE_STATUS } from "../enums/transaction";
import { TransformRawMandateData } from "../logic/investors";
import { generateMandateDatesBasedOnYear } from "../utils/transactions/mandate";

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

        // Authorize mandate with fintech primitives

        await updateMandate(String(mandate._id), { status: MANDATE_STATUS.ACTIVE })

        let updatedMandateObj = await getMandateById(String(mandate._id));
        let mandateObj = TransformRawMandateData(updatedMandateObj);
        mandateObj.isActive = true; // Since we are immediately authorizing the mandate after creation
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
    const _id = req.params.mandateId as string;
    if (!_id) {
        next(new AppError("Please provide valid mandate id", HttpStatus.BAD_REQUEST));
        return;
    }
    try {
        await updateMandate(String(_id), { status: MANDATE_STATUS.ACTIVE });
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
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
