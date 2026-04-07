import express from "express"
import { createMember, getAllMembersByParentId, getMemberInfoById } from "../models/members"
import { createAuthorisation } from "../models/authorisationmanagement";
import { createProfile } from "../models/profile";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import profileConstants from "../constants/profile";
import * as AuthType from "../types/auth"
import { isMinor } from "../utils/util";
import { InitializeInvestorProfileMinorMember, InitializeInvestorProfile } from "../logic/users";
import { getProfileByUserId } from "../models/investormasters/investorprofilemaster";

const CreateMember = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const b = req.body
    let { userInfoId: parentId } = req.user as AuthType.UserType;

    let member = await createMember({ userName: `${b.firstName} ${b.lastName}`, parentId })
    if (!isMinor(b.birthday)) {
        await InitializeInvestorProfile({ ...b, _id: member._id }, true);
        return res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    }

    let gaurdian = await getProfileByUserId(parentId)

    await InitializeInvestorProfileMinorMember({
        ...b, _id: member._id,
        guardianName: gaurdian ? gaurdian.name : undefined,
        guardianBirthday: gaurdian ? gaurdian.dateOfBirth : undefined,
        guardianPan: gaurdian ? gaurdian.pan : undefined
    }, b.nominee);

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