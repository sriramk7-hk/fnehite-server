import express from "express";
import { createUser, getAllUsers, getUserByEmail, getUserInfoById } from "../models/users";
import { createAuthorisation, getUserInfoByAuthId } from "../models/authorisationmanagement";
import { createProfile } from "../models/profile";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import profileConstants from "../constants/profile";
import * as AuthType from "../types/auth";
import { InitializeInvestorProfile } from "../logic/users";
import { SyncFolioDefaults } from "../logic/investor-logic";
const CreateUser = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const b = req.body

    let existingUser = await getUserByEmail(b.email)
    if (existingUser) {
        next(new AppError("User Already Exists!", HttpStatus.BAD_REQUEST));
        return;
    }
    
    let user = await createUser({ userName: `${b.firstName} ${b.lastName}`, email: b.email })
    let profile = await createProfile(profileConstants.ADMIN_PROFILE)

    await InitializeInvestorProfile({ ...b, _id: user._id });
    await createAuthorisation({ userId: b.email, password: b.password, userInfo: user._id, userType: constants.RELATIONAL_DB_NAMES.USERS, profileId: profile._id })
    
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