import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { CybrillaPOAGateWayServiceClient } from "../utils/axios";
import fintechPrimitives from "../constants/fintech-primitives";

export const PreVerification = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { pan, aadhaar, name, dob } = req.body;

        const response = await CybrillaPOAGateWayServiceClient.post(fintechPrimitives.POA_ENDPOINTS.PRE_VERIFICATION, {
            pan,
            aadhaar,
            name,
            date_of_birth: dob
        });

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: response.data });
    } catch (error: any) {
        next(new AppError(error.response?.data?.message || 'Pre-verification failed', HttpStatus.BAD_REQUEST));
    }
}