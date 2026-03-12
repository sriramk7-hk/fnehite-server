import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createPreVerification, getPreVerification, parsePreVerificationResponse, updateLocalVerificationFlags } from "../utils/preverification";
import { createVerificationTransaction, findVerificationByInvestorAndIdentifiers, updateVerificationTransaction } from "../models/verificationtransaction";
import { VERIFICATION_STATUS } from "../enums/verification";


export const PreVerification = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorProfileId, pan, name, ifsc, dob, accountNumber } = req.body;

        if (!investorProfileId) {
            return next(new AppError('investorProfileId is required', HttpStatus.BAD_REQUEST));
        }

        const identifiers: Record<string, any> = {};
        if (pan) identifiers.pan = pan;
        if (accountNumber) identifiers.accountNumber = accountNumber;
        if (ifsc) identifiers.ifsc = ifsc;

        // check for existing transaction
        let existing = await findVerificationByInvestorAndIdentifiers(investorProfileId, identifiers);

        // parse remote response helper now lives in utils

        if (existing && existing.cybrillaId && existing.status !== VERIFICATION_STATUS.FAILED) {
            const remote = await getPreVerification(existing.cybrillaId);
            const parsed = parsePreVerificationResponse(remote);
            const updated = await updateVerificationTransaction(String(existing._id), { cybrillaId: parsed.cybrillaId, status: parsed.overallStatus, errorCode: parsed.errorCode, errorReason: parsed.errorReason,
                    name: parsed.name, pan: parsed.pan, dob: parsed.dob, bank: parsed.verifiedAccount
                });
            // update local flags
            await updateLocalVerificationFlags(investorProfileId, parsed);
            return res.status(HttpStatus.OK).send({ data: updated });
        }

        // no existing transaction -> create local then call Cybrilla
        const newTx = await createVerificationTransaction({ investorProfileId, status: VERIFICATION_STATUS.CREATED });
        try {
            const remoteResp = await createPreVerification({ pan, name, dob, accountNumber, ifsc, investor_identifier: pan });
            const parsed = parsePreVerificationResponse(remoteResp);
            const updated = await updateVerificationTransaction(String(newTx._id), 
                { cybrillaId: parsed.cybrillaId, status: parsed.overallStatus, errorCode: parsed.errorCode, errorReason: parsed.errorReason,
                    name: parsed.name, pan: parsed.pan, dob: parsed.dob, bank: parsed.verifiedAccount
                });
            await updateLocalVerificationFlags(investorProfileId, parsed);
            return res.status(HttpStatus.OK).send({ data: updated });
        } catch (err: any) {
            await updateVerificationTransaction(String(newTx._id), { status: VERIFICATION_STATUS.FAILED, errorReason: err?.message || 'Cybrilla call failed' });
            return next(new AppError(err?.response?.data?.message || 'Pre-verification failed', HttpStatus.BAD_REQUEST));
        }

    } catch (error: any) {
        next(new AppError(error.response?.data?.message || 'Pre-verification failed', HttpStatus.BAD_REQUEST));
    }
}