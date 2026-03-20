

import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { InitializeAddressMaster } from "../logic/users";
import { logger } from "../utils/logger";

const CreateAddress = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { investorprofileId, addressObj } = req.body as any;

    let investorProfile = await getProfileById(investorprofileId);
    if (!investorProfile) {
        next(new AppError("Investor Profile Not Found!", HttpStatus.BAD_REQUEST));
        return;
    }

    try {

        let address = await InitializeAddressMaster((investorProfile?.investorProfileId || ""), investorprofileId, addressObj);

        if (!address) {
            next(new AppError("Error while adding address!", HttpStatus.INTERNAL_SERVER_ERROR));
            return;
        }
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, address })

    } catch (error: any) {
        logger.error("Error in CreateAddress", error.response?.data || error.message);
        next(new AppError("Error while adding address!", HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

export { CreateAddress }