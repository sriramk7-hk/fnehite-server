import * as AuthType from "../types/auth"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import express from "express"
import { InitializeBankAccountMaster } from "../logic/bank-accounts"
import { getInvestorProfiles, getProfileById } from "../models/investormasters/investorprofilemaster";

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
    let { userInfoId: parentId } = req.user as AuthType.UserType;

    let bankaccount = {}

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, bankaccount })
}

export { GetBankAccountsByInvestorProfile, CreateBankAccounts, UpdateBankAccounts }