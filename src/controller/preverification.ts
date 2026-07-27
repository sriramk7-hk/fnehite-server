import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { runPreVerification } from "../logic/preverification";

export const PreVerification = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorProfileId, pan, name, ifsc, dob, accountNumber, isPanVerification, isBankVerification } = req.body;

        const result = await runPreVerification({
            investorProfileId, pan, name, ifsc, dob, accountNumber, isPanVerification, isBankVerification
        });

        if (!result.ok) {
            return next(new AppError(result.error || 'Pre-verification failed', HttpStatus.BAD_REQUEST));
        }

        const responseData: Record<string, any> = { status: constants.SUCCESS };
        if (isPanVerification) responseData.isPanVerified = result.isPanVerified;
        if (isBankVerification) responseData.isBankVerified = result.isBankVerified;
        return res.status(HttpStatus.OK).send(responseData);
    } catch (error: any) {
        next(new AppError(error?.response?.data?.message || error?.message || 'Pre-verification failed', HttpStatus.BAD_REQUEST));
    }
}
