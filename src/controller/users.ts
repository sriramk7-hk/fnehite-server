import express from "express";
import { createUser, getAllUsers, getUserByEmail, getUserInfoById } from "../models/users";
import { createAuthorisation, getUserInfoByAuthId } from "../models/authorisationmanagement";
import { createProfile } from "../models/profile";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import profileConstants from "../constants/profile";
import * as AuthType from "../types/auth";
import { InitializeInvestorProfile, InitializeAddressMaster } from "../logic/users";
import { InitializeBankAccountMaster, InitializeMfInvestmentAccountIfNotPresent } from "../logic/bank-accounts";
import { getProfileByUserId } from "../models/investormasters/investorprofilemaster";
import { triggerPreVerificationAsync } from "../logic/preverification";
import { logger } from "../utils/logger";
import { VerifyContactVerificationToken } from "../utils/token-generation";

const CreateUser = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const b = req.body

    if (!VerifyContactVerificationToken(b.emailVerificationToken, { target: 'email', value: b.email })) {
        next(new AppError("Email is not verified. Please verify your email and try again.", HttpStatus.BAD_REQUEST));
        return;
    }
    if (!VerifyContactVerificationToken(b.mobileVerificationToken, { target: 'phone', value: b.mobileNumber })) {
        next(new AppError("Mobile number is not verified. Please verify your mobile and try again.", HttpStatus.BAD_REQUEST));
        return;
    }

    let existingUser = await getUserByEmail(b.email)
    if (existingUser) {
        next(new AppError("User Already Exists!", HttpStatus.BAD_REQUEST));
        return;
    }

    let user = await createUser({ userName: `${b.firstName} ${b.lastName}`, email: b.email })
    let profile = await createProfile(profileConstants.ADMIN_PROFILE)

    await InitializeInvestorProfile({ ...b, _id: user._id });
    await createAuthorisation({ userId: b.email, password: b.password, userInfo: user._id, userType: constants.RELATIONAL_DB_NAMES.USERS, profileId: profile._id })

    const investorProfile = await getProfileByUserId(String(user._id));

    if (investorProfile?.investorProfileId) {
        try {
            await InitializeMfInvestmentAccountIfNotPresent(
                investorProfile.investorProfileId,
                String(investorProfile._id)
            );
        } catch (err: any) {
            logger.error("CreateUser: mf investment account setup failed", err?.response?.data ?? err?.message ?? err);
        }
    }

    if (b.address && investorProfile?.investorProfileId) {
        try {
            await InitializeAddressMaster(
                investorProfile.investorProfileId,
                String(investorProfile._id),
                { ...b.address, isPrimary: true }
            );
        } catch (err: any) {
            logger.error("CreateUser: address setup failed", err?.response?.data ?? err?.message ?? err);
        }
    }

    if (b.bank) {
        try {
            if (investorProfile?.investorProfileId) {
                await InitializeBankAccountMaster(investorProfile.investorProfileId, String(investorProfile._id), b.bank);

                triggerPreVerificationAsync({
                    investorProfileId: String(investorProfile._id),
                    pan: b.pan,
                    name: `${b.firstName} ${b.lastName}`,
                    dob: b.birthday,
                    ifsc: b.bank.ifscCode,
                    accountNumber: b.bank.accountNumber,
                    isPanVerification: true,
                    isBankVerification: true,
                });
            }
        } catch (err: any) {
            logger.error("CreateUser: bank/verification setup failed", err?.response?.data ?? err?.message ?? err);
        }
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS })
}

const GetAllUsers = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let users = await getAllUsers()

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, users })
}

const GetUserInfoById = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const _id = req.params.id as string
    if (!_id) {
        next(new AppError("Please provide valid user id", HttpStatus.BAD_REQUEST));
        return;
    }
    let user = await getUserInfoById(_id)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, user })
}

const GetUserInfoByToken = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { id: _id } = req.user as AuthType.UserType;
    if (!_id) {
        next(new AppError("Please provide valid user id", HttpStatus.BAD_REQUEST));
        return;
    }
    let user = await getUserInfoByAuthId(_id)

    console.log(user)

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, user })
}


export { CreateUser, GetAllUsers, GetUserInfoById, GetUserInfoByToken }
