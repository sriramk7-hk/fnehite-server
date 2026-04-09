

import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { InitializeAddressMaster } from "../logic/users";
import { logger } from "../utils/logger";
import addressMasterModal from "../models/investormasters/addressmaster";
import { SyncFolioDefaults } from "../logic/investor-logic";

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

const DeleteAddress = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { addressId } = req.params;
        const { investorProfileId } = req.body;

        if (!addressId || !investorProfileId) {
            throw new AppError("addressId and investorProfileId are required", HttpStatus.BAD_REQUEST);
        }

        await addressMasterModal.findByIdAndDelete(addressId);

        // Sync folio defaults after deletion
        await SyncFolioDefaults(investorProfileId);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

export { CreateAddress, DeleteAddress }