import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { createPreVerification, getPreVerification, parsePreVerificationResponse, updateLocalVerificationFlags } from "../utils/preverification";
import { createVerificationTransaction, findVerificationByInvestorAndIdentifiers, updateVerificationTransaction } from "../models/verificationtransaction";
import { VERIFICATION_STATUS } from "../enums/verification";
import { getProfileById } from "../models/investormasters/investorprofilemaster";

export const PreVerification = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorProfileId, pan, name, ifsc, dob, accountNumber, isPanVerification, isBankVerification } = req.body;

        if (!investorProfileId) {
            return next(new AppError('investorProfileId is required', HttpStatus.BAD_REQUEST));
        }

        let investorProfile = await getProfileById(investorProfileId);
        if (!investorProfile) {
            return next(new AppError('Investor profile not found', HttpStatus.BAD_REQUEST));
        }

        const identifiers: Record<string, any> = {};
        if (pan) identifiers.pan = pan;
        if (accountNumber) identifiers.accountNumber = accountNumber;

        // check for existing transaction
        let existing = await findVerificationByInvestorAndIdentifiers(investorProfileId, identifiers);

        if (existing && existing.cybrillaId && existing.status !== VERIFICATION_STATUS.FAILED) {
            const remote = await getPreVerification(existing.cybrillaId);
            const parsed = parsePreVerificationResponse(remote);
            const updated = await updateVerificationTransaction(String(existing._id), { cybrillaId: parsed.cybrillaId, status: parsed.overallStatus, errorCode: parsed.errorCode, errorReason: parsed.errorReason,
                    name: parsed.name, pan: parsed.pan, dob: parsed.dob, bank: parsed.verifiedAccount
                });
            // update local flags
            await updateLocalVerificationFlags(investorProfileId, parsed);
            
            let responseData: Record<string, any> = { status: constants.SUCCESS };
            if (isPanVerification) responseData.isPanVerified = parsed.pan.isVerified;
            if (isBankVerification) responseData.isBankVerified = parsed.verifiedAccount.isVerified;
            return res.status(HttpStatus.OK).send(responseData);
        }

        // no existing transaction -> create local then call Cybrilla
        const newTx = await createVerificationTransaction({ investorProfileId, status: VERIFICATION_STATUS.CREATED });
        try {
            const remoteResp = await createPreVerification({ pan, name, dob, accountNumber, ifsc, investor_identifier: investorProfile?.pan });

            console.log("Cybrilla pre-verification response:", remoteResp);
            const parsed = parsePreVerificationResponse(remoteResp);
            const updated = await updateVerificationTransaction(String(newTx._id), 
                { cybrillaId: parsed.cybrillaId, status: parsed.overallStatus, errorCode: parsed.errorCode, errorReason: parsed.errorReason,
                    name: parsed.name, pan: parsed.pan, dob: parsed.dob, bank: parsed.verifiedAccount
                });
            await updateLocalVerificationFlags(investorProfileId, parsed);
            let responseData: Record<string, any> = { status: constants.SUCCESS };
            if (isPanVerification) responseData.isPanVerified = parsed.pan.isVerified;
            if (isBankVerification) responseData.isBankVerified = parsed.verifiedAccount.isVerified;
            return res.status(HttpStatus.OK).send(responseData);
        } catch (err: any) {
            console.log("create", err?.response?.data?.error || err.message || err);
            await updateVerificationTransaction(String(newTx._id), { status: VERIFICATION_STATUS.FAILED, errorReason: err?.message || 'Cybrilla call failed' });
            return next(new AppError(err?.response?.data?.message || 'Pre-verification failed', HttpStatus.BAD_REQUEST));
        }

    } catch (error: any) {

        console.log("overall", error)
        next(new AppError(error.response?.data?.message || 'Pre-verification failed', HttpStatus.BAD_REQUEST));
    }
}