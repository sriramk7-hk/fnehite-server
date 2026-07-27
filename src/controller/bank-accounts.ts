import * as AuthType from "../types/auth"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import express from "express"
import { InitializeBankAccountMaster } from "../logic/bank-accounts"
import InvestorProfileModal, { getInvestorProfiles, getProfileById } from "../models/investormasters/investorprofilemaster";
import bankAccountMasterModal, { getBankAccountById } from "../models/investormasters/bankaccountmaster";
import { SyncFolioDefaults } from "../logic/investor-logic";
import DB from "../utils/db";

const GetBankAccountsByInvestorProfile = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { investorprofile: investorProfileId } = req.params as any;

    let bankaccounts = await getInvestorProfiles(investorProfileId)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, bankaccounts })
}

const CreateBankAccounts = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { investorprofileId: investorprofileId, bankaccountObj } = req.body as any

    console.log("Received request to create bank account with data:", { investorprofileId, bankaccountObj });
    let profile = await getProfileById(investorprofileId)
    if (!profile) {
        next(new AppError("No profile found", HttpStatus.BAD_REQUEST));
        return
    }
    let bankaccount = await InitializeBankAccountMaster(profile.investorProfileId || "", investorprofileId, bankaccountObj)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, bankaccount })
}

const UpdateBankAccounts = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // Current bank account editing is not allowed as per business rules.
    next(new AppError("Editing bank accounts is not supported. Please delete and add a new one.", HttpStatus.BAD_REQUEST));
}

const SetPrimaryBankAccount = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { bankId } = req.params;
        const { investorProfileId } = req.body;

        if (!bankId || !investorProfileId) {
            throw new AppError("bankId and investorProfileId are required", HttpStatus.BAD_REQUEST);
        }

        // 1. Reset all banks for this investor to non-primary
        await bankAccountMasterModal.updateMany(
            { investorProfileId: DB.getObjectId(investorProfileId) },
            { $set: { isPrimary: false } }
        );

        // 2. Set this bank as primary
        const newPrimary = await bankAccountMasterModal.findByIdAndUpdate(bankId, { $set: { isPrimary: true } }, { new: true });

        // 3. Mirror the new primary's verification status onto the profile flag used by completion
        await InvestorProfileModal.findOneAndUpdate(
            { _id: DB.getObjectId(investorProfileId) },
            { isBankAccountVerified: !!newPrimary?.isVerified }
        );

        // 4. Sync folio defaults
        await SyncFolioDefaults(investorProfileId);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

const DeleteBankAccount = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const bankId = req.params.bankId as string;
        const { investorProfileId } = req.body;

        if (!bankId || !investorProfileId) {
            throw new AppError("bankId and investorProfileId are required", HttpStatus.BAD_REQUEST);
        }

        const bankAccount = await getBankAccountById(bankId);
        if (bankAccount?.isPrimary) {
            throw new AppError("Cannot delete primary bank account. Please set another bank account as primary first.", HttpStatus.BAD_REQUEST);
        }

        await bankAccountMasterModal.findByIdAndDelete(bankId);

        // Sync folio defaults after deletion to pick the next available bank
        await SyncFolioDefaults(investorProfileId);

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

export { GetBankAccountsByInvestorProfile, CreateBankAccounts, UpdateBankAccounts, SetPrimaryBankAccount, DeleteBankAccount }