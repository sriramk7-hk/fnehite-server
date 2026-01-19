import express from "express"
import { createMember, getAllMembersByParentId, getMemberInfoById } from "../models/members"
import { createAuthorisation } from "../models/authorisationmanagement";
import { createProfile } from "../models/profile";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import profileConstants from "../constants/profile";
import * as AuthType from "../types/auth"

const CreateMember = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const b = req.body
    let { id: parentId } = req.user as AuthType.UserType;
    let member = await createMember({ userName: b.userName, email: b.email, parentId })

    // TO-DO: When Login Functionality is implemented
    // let profile = await createProfile(profileConstants.MEMBER)
    // await createAuthorisation({ userId: b.email, password: b.password, userInfo: member._id, userType: constants.RELATIONAL_DB_NAMES.MEMBERS, profileId: profile._id })
    
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS })
}

const GetMembersByParentId = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const parentId = req.params.parentId as string
    if (!parentId) {
        next(new AppError("Please provide valid parent id", HttpStatus.BAD_REQUEST));
        return;
    }
    
    let members = await getAllMembersByParentId(parentId)
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, members })
}

const GetMembersByParentIdToken = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    let { id: parentId } = req.user as AuthType.UserType;
    if (!parentId) {
        next(new AppError("Please provide valid parent id", HttpStatus.BAD_REQUEST));
        return;
    }
    
    let members = await getAllMembersByParentId(parentId)
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, members })
}

const GetMemberById = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const _id = req.params.memberId as string
    if (!_id) {
        next(new AppError("Please provide valid member id", HttpStatus.BAD_REQUEST));
        return;
    }
    
    let member = await getMemberInfoById(_id)
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, member })
}

export { CreateMember, GetMembersByParentId, GetMemberById, GetMembersByParentIdToken }