import express from "express";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { InitializeEmailMaster } from "../logic/users";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { setPrimaryEmailById, deleteEmailById, getEmailMasterById } from "../models/investormasters/emailmaster";
import { SyncFolioDefaults } from "../logic/investor-logic";

const CreateEmail = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorProfileId, email } = req.body;
        if (!investorProfileId || !email) {
            throw new AppError("investorProfileId and email are required", HttpStatus.BAD_REQUEST);
        }

        let investor = await getProfileById(investorProfileId);

        let emailObj = await InitializeEmailMaster(investor?.investorProfileId as string, investorProfileId, email);
        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, email: emailObj });
    } catch (error) {
        next(error);
    }
}

const DeleteEmail = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const emailId = req.params.emailId as string;
        const { investorProfileId } = req.body;

        if (!emailId || !investorProfileId) {
            throw new AppError("emailId and investorProfileId are required", HttpStatus.BAD_REQUEST);
        }

        const email = await getEmailMasterById(emailId);
        if (email?.isPrimary) {
            throw new AppError("Cannot delete primary email. Please set another email as primary first.", HttpStatus.BAD_REQUEST);
        }

        await deleteEmailById(emailId as string);

        // Sync folio defaults after deletion
        await SyncFolioDefaults(investorProfileId);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

const SetPrimaryEmail = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const emailId = req.params.emailId as string;
        const { investorProfileId } = req.body;

        if (!emailId || !investorProfileId) {
            throw new AppError("emailId and investorProfileId are required", HttpStatus.BAD_REQUEST);
        }

        await setPrimaryEmailById(investorProfileId, emailId);

        // Sync folio defaults
        await SyncFolioDefaults(investorProfileId);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

export { CreateEmail, DeleteEmail, SetPrimaryEmail }
