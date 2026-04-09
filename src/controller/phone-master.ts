import express from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { InitializePhoneNumberMaster } from "../logic/users";
import { deletePhoneById, setPrimaryPhoneById, getPhoneNumberMasterById } from "../models/investormasters/phonenumbermaster";
import { SyncFolioDefaults } from "../logic/investor-logic";
import { getProfileById } from "../models/investormasters/investorprofilemaster";

const CreatePhone = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorProfileId, mobileNumber } = req.body;
        if (!investorProfileId || !mobileNumber) {
            throw new AppError("investorProfileId and mobileNumber are required", HttpStatus.BAD_REQUEST);
        }

        let investor = await getProfileById(investorProfileId);

        let phone = await InitializePhoneNumberMaster(investor?.investorProfileId as string, investorProfileId, mobileNumber);
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, phone });
    } catch (error) {
        next(error);
    }
}

const DeletePhone = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const phoneId = req.params.phoneId as string;
        const { investorProfileId } = req.body;

        if (!phoneId || !investorProfileId) {
            throw new AppError("phoneId and investorProfileId are required", HttpStatus.BAD_REQUEST);
        }

        const phone = await getPhoneNumberMasterById(phoneId);
        if (phone?.isPrimary) {
            throw new AppError("Cannot delete primary phone number. Please set another phone number as primary first.", HttpStatus.BAD_REQUEST);
        }

        await deletePhoneById(phoneId as string);

        // Sync folio defaults after deletion
        await SyncFolioDefaults(investorProfileId);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

const SetPrimaryPhone = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const phoneId = req.params.phoneId as string;
        const { investorProfileId } = req.body;

        if (!phoneId || !investorProfileId) {
            throw new AppError("phoneId and investorProfileId are required", HttpStatus.BAD_REQUEST);
        }

        await setPrimaryPhoneById(investorProfileId, phoneId);

        // Sync folio defaults
        await SyncFolioDefaults(investorProfileId);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

export { CreatePhone, DeletePhone, SetPrimaryPhone }
