import express from "express";
import HttpStatus from 'http-status';
import constants from "../constants";
import fintechPrimitives from "../constants/fintech-primitives";
import { MANDATE_TYPE } from "../enums/transaction";
import { TransformRawMandateData } from "../logic/investors";
import { synchronizeMandate } from '../logic/payment-events';
import { getBankAccountById } from "../models/investormasters/bankaccountmaster";
import PaymentOperation from '../models/payment-operation';
import { createMandate, getMandateById, getMandatesByInvestorId, updateMandate } from "../models/transactionmasters/mandatemaster";
import { getActiveSIPOrdersByMandateId } from "../models/transactionmasters/ordermaster";
import { AppError } from "../utils/error-handler";
import { authorizeMandate, cancelMandate, createMandateMaster, generateMandateDatesBasedOnYear } from "../utils/transactions/mandate";

// Create Mandate
const CreateMandate = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {

        let { investorId, mandateName, bankAccountId, maxAmount } = req.body;

        if (!investorId || !bankAccountId || !mandateName || !maxAmount) {
            next(new AppError("Please provide all required fields", HttpStatus.BAD_REQUEST));
            return;
        }

        const bankAccount = await getBankAccountById(bankAccountId);
        if (!bankAccount || String(bankAccount.investorProfileId) !== investorId) throw new AppError('Bank account does not belong to this investor', 403);
        const { startDate, endDate } = generateMandateDatesBasedOnYear()
        const mandate = await createMandate({
            investorId, mandateName, bankAccountId, maxAmount,
            startDate, endDate
        });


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

        await PaymentOperation.updateOne({ _id: res.locals.paymentOperationId }, { $set: { providerResponse: { kind: 'MANDATE', mandateId: mandate._id, remote: respData } } });
        if (!respData?.id) throw new Error('Missing mandate reference');
        if (respData && respData.id) {
            await updateMandate(String(mandate._id), { mandateReferenceId: respData.mandate_ref, mandateOldReferenceId: respData.id });
        }

        let mandateObj = TransformRawMandateData(mandate);
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, mandate: mandateObj });
    } catch (err) {
        next(err instanceof AppError ? err : new AppError("Mandate creation is being verified. Check AutoPay before trying again.", 503));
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
        let mandate = await getMandateById(_id);
        if (mandate?.mandateOldReferenceId) mandate = await synchronizeMandate(mandate);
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

        if (!mandate?.mandateOldReferenceId) throw new AppError('Mandate creation is still being verified', 409);
        mandate = await synchronizeMandate(mandate);
        if (mandate?.status === 'active') return res.send({ message: constants.SUCCESS, status: 'active' });
        if (mandate?.status === 'inactive') throw new AppError('Mandate cannot be authorized', 409);
        if (mandate?.authorizationUrl) return res.send({ message: constants.SUCCESS, authorizationUrl: mandate.authorizationUrl });
        try { await PaymentOperation.create({ _id: 'mandate-auth:' + mandateId }); }
        catch (error: any) { if (error.code === 11000) throw new AppError('Authorization is being verified. Check AutoPay status.', 409); throw error; }
        let respData = await authorizeMandate({
            mandate_id: mandate?.mandateOldReferenceId,
            payment_postback_url: fintechPrimitives.POST_BACK_URLS.MANDATE_SUCCESS
        })

        if (respData && respData.token_url) {
            await updateMandate(String(mandateId), { authorizationUrl: respData.token_url });
            res.status(HttpStatus.OK).send({ message: constants.SUCCESS, authorizationUrl: respData.token_url });
            return;
        }

        next(new AppError("Authorization is being verified. Check AutoPay status.", 503));
    } catch (err) {
        next(err instanceof AppError ? err : new AppError("Authorization is being verified. Check AutoPay status.", 503));
    }
}

const CancelMandate = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const _id = req.params.mandateId as string;
    if (!_id) {
        next(new AppError("Please provide valid mandate id", HttpStatus.BAD_REQUEST));
        return;
    }
    try {
        let mandate = await getMandateById(_id);
        if (!mandate) {
            next(new AppError("Mandate not found", HttpStatus.NOT_FOUND));
            return;
        }

        let activeSIPOrders = await getActiveSIPOrdersByMandateId(_id);
        if (activeSIPOrders && activeSIPOrders.length > 0) {
            next(new AppError("Cannot cancel mandate. It is linked to one or more active purchase plans.", HttpStatus.BAD_REQUEST));
            return;
        }

        if (mandate.mandateOldReferenceId) {
            await cancelMandate(mandate.mandateOldReferenceId.toString());
        }

        await updateMandate(_id, { status: 'inactive', providerStatus: 'cancelled' });

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (err: any) {
        next(new AppError(err.message || "Failed to cancel mandate", HttpStatus.BAD_REQUEST));
    }
}

export { AuthorizeMandate,CancelMandate,CreateMandate,GetMandateById,GetMandatesByInvestorId };
