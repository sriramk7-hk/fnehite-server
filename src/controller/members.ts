import express from "express"
import { createMember, getAllMembersByParentId, getMemberInfoById, updateMemberById } from "../models/members"
import { createAuthorisation } from "../models/authorisationmanagement";
import { createProfile } from "../models/profile";
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import profileConstants from "../constants/profile";
import * as AuthType from "../types/auth"
import { isMinor, formatISODate } from "../utils/util";
import { InitializeInvestorProfileMinorMember, InitializeInvestorProfile, InitializeAddressMaster } from "../logic/users";
import { getProfileByUserId, getProfileById, updateProfileById, createProfile as createInvestorProfileRow, getInvestorProfiles } from "../models/investormasters/investorprofilemaster";
import { TAX_STATUS } from "../enums/investormasters";

import { updateInvestorProfile } from "../utils/investment/investor-profile";
import { getPresignedUploadUrl } from "../utils/r2";
import { createMedia, updateMediaStatus } from "../models/media";
import { MEDIA_STATUS } from "../enums/status";
import { nanoid } from "nanoid";
import { updateUserById } from "../models/users";
import { InitializeBankAccountMaster, InitializeMfInvestmentAccountIfNotPresent } from "../logic/bank-accounts";
import { triggerPreVerificationAsync } from "../logic/preverification";
import { logger } from "../utils/logger";
import { VerifyContactVerificationToken } from "../utils/token-generation";

const CreateMember = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const b = req.body
    let { userInfoId: parentId } = req.user as AuthType.UserType;

    if (Boolean(b.recordOnly) && !isMinor(b.birthday)) {
        next(new AppError("Record-only tracking is only supported for minors.", HttpStatus.BAD_REQUEST));
        return;
    }

    const isRecordOnlyMinor = Boolean(b.recordOnly) && isMinor(b.birthday);

    if (isRecordOnlyMinor) {
        if (!b.guardianInvestorProfileId) {
            next(new AppError("guardianInvestorProfileId is required for a record-only minor.", HttpStatus.BAD_REQUEST));
            return;
        }

        const guardian = await getProfileById(b.guardianInvestorProfileId);
        if (!guardian) {
            next(new AppError("Guardian profile not found.", HttpStatus.NOT_FOUND));
            return;
        }
        if (guardian.recordOnly === true || guardian.isMinor === true || !guardian.investorProfileId) {
            next(new AppError("Selected guardian must be an onboarded adult member.", HttpStatus.BAD_REQUEST));
            return;
        }

        const householdProfiles = await getInvestorProfiles(parentId);
        const guardianInHousehold = householdProfiles.some(p => String(p._id) === String(guardian._id));
        if (!guardianInHousehold) {
            next(new AppError("Selected guardian does not belong to your household.", HttpStatus.FORBIDDEN));
            return;
        }

        const minorMember = await createMember({ userName: `${b.firstName} ${b.lastName}`, parentId });

        await createInvestorProfileRow({
            name: `${b.firstName} ${b.lastName}`,
            dateOfBirth: new Date(b.birthday),
            userType: constants.RELATIONAL_DB_NAMES.MEMBERS,
            userInfo: minorMember._id,
            isMinor: true,
            recordOnly: true,
            taxStatus: TAX_STATUS.RESIDENT_MINOR,
            guardianInvestorProfileId: guardian._id,
            guardianName: guardian.name,
            guardianDateOfBirth: guardian.dateOfBirth ? formatISODate(new Date(guardian.dateOfBirth as any)) : undefined,
            guardianPan: guardian.pan,
            pan: b.pan || undefined,
            gender: b.gender || undefined,
        });

        return res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    }

    if (!VerifyContactVerificationToken(b.emailVerificationToken, { target: 'email', value: b.email })) {
        next(new AppError("Email is not verified. Please verify the email and try again.", HttpStatus.BAD_REQUEST));
        return;
    }
    if (!VerifyContactVerificationToken(b.mobileVerificationToken, { target: 'phone', value: b.mobileNumber })) {
        next(new AppError("Mobile number is not verified. Please verify the mobile and try again.", HttpStatus.BAD_REQUEST));
        return;
    }

    let member = await createMember({ userName: `${b.firstName} ${b.lastName}`, parentId })
    if (!isMinor(b.birthday)) {
        await InitializeInvestorProfile({ ...b, _id: member._id }, true);

        const investorProfile = await getProfileByUserId(String(member._id));

        if (investorProfile?.investorProfileId) {
            try {
                await InitializeMfInvestmentAccountIfNotPresent(
                    investorProfile.investorProfileId,
                    String(investorProfile._id)
                );
            } catch (err: any) {
                logger.error("CreateMember: mf investment account setup failed", err?.response?.data ?? err?.message ?? err);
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
                logger.error("CreateMember: address setup failed", err?.response?.data ?? err?.message ?? err);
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
                logger.error("CreateMember: bank/verification setup failed", err?.response?.data ?? err?.message ?? err);
            }
        }

        return res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    }

    let gaurdian = await getProfileByUserId(parentId)

    await InitializeInvestorProfileMinorMember({
        ...b, _id: member._id,
        guardianName: gaurdian ? gaurdian.name : undefined,
        guardianBirthday: gaurdian ? gaurdian.dateOfBirth : undefined,
        guardianPan: gaurdian ? gaurdian.pan : undefined
    }, b.nominee);

    const minorProfile = await getProfileByUserId(String(member._id));

    if (minorProfile?.investorProfileId) {
        try {
            await InitializeMfInvestmentAccountIfNotPresent(
                minorProfile.investorProfileId,
                String(minorProfile._id)
            );
        } catch (err: any) {
            logger.error("CreateMember (minor): mf investment account setup failed", err?.response?.data ?? err?.message ?? err);
        }
    }

    if (b.address && minorProfile?.investorProfileId) {
        try {
            await InitializeAddressMaster(
                minorProfile.investorProfileId,
                String(minorProfile._id),
                { ...b.address, isPrimary: true }
            );
        } catch (err: any) {
            logger.error("CreateMember (minor): address setup failed", err?.response?.data ?? err?.message ?? err);
        }
    }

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

    const member = await getMemberInfoById(_id);
    if (!member) {
        next(new AppError("Member not found", HttpStatus.NOT_FOUND));
        return;
    }

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, member })
}

const UpdateMember = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const memberId = req.params.memberId as string;
        const { firstName, lastName, profileImage, mediaId } = req.body;

        if (!memberId) {
            next(new AppError("Member ID is required", HttpStatus.BAD_REQUEST));
            return;
        }

        // 1. Update Member collection
        const memberUpdate: any = {};
        if (firstName && lastName) memberUpdate.userName = `${firstName} ${lastName}`;
        if (mediaId) memberUpdate.profileImage = mediaId;

        let investor = await getProfileById(memberId)

        if (investor?.userType === constants.RELATIONAL_DB_NAMES.MEMBERS) {
            await updateMemberById(String(investor.userInfo), { $set: memberUpdate });
        } else if (investor?.userType === constants.RELATIONAL_DB_NAMES.USERS) {
            await updateUserById(String(investor.userInfo), { $set: memberUpdate });
        }

        if (investor) {
            if (firstName && lastName) {
                await updateProfileById(String(investor?._id), { $set: { name: `${firstName} ${lastName}` } });

                // 3. Update Third-Party API

                // Name cannot be modified once set.
                // await updateInvestorProfile(investor.investorProfileId || "", {
                //     name: `${firstName} ${lastName}`
                // });
            }
        }

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS });
    } catch (error) {
        next(error);
    }
}

const RequestPhotoUpload = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { id: userId } = req.user as AuthType.UserType;
        const { memberId: investorId, fileType, fileName } = req.body;

        if (!investorId || !fileType) {
            next(new AppError("memberId and fileType are required", HttpStatus.BAD_REQUEST));
            return;
        }

        const extension = fileName ? fileName.split('.').pop() : 'jpg';
        const storageKey = `profiles/${investorId}/${nanoid()}.${extension}`;

        const presignedUrl = await getPresignedUploadUrl(storageKey, fileType);

        const media = await createMedia({
            storageKey,
            mediaType: fileType.split('/')[0].toUpperCase(),
            mimeType: fileType,
            userId,
            status: MEDIA_STATUS.PENDING,
        });

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: { presignedUrl, mediaId: media._id, storageKey }
        });
    } catch (error) {
        next(error);
    }
};

const ConfirmPhotoUpload = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { memberId: investorId, mediaId, storageKey } = req.body;

        if (!investorId || !mediaId || !storageKey) {
            next(new AppError("memberId, mediaId and storageKey are required", HttpStatus.BAD_REQUEST));
            return;
        }

        // 1. Mark media as ready
        await updateMediaStatus(mediaId, MEDIA_STATUS.READY);

        let investor = await getProfileById(investorId)

        // Save the R2 storageKey directly on the profile so reads don't need a populate hop.
        if (investor?.userType === constants.RELATIONAL_DB_NAMES.MEMBERS) {
            await updateMemberById(String(investor.userInfo), { $set: { profileImage: storageKey } });
        } else if (investor?.userType === constants.RELATIONAL_DB_NAMES.USERS) {
            await updateUserById(String(investor.userInfo), { $set: { profileImage: storageKey } });
        }


        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: { storageKey, mediaId } });
    } catch (error) {
        next(error);
    }
};

const GetGuardianCandidates = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        let { userInfoId: parentId } = req.user as AuthType.UserType;
        const householdProfiles = await getInvestorProfiles(parentId);

        const candidates = householdProfiles
            .filter((p: any) => p.recordOnly !== true && p.isMinor !== true && p.investorProfileId)
            .map((p: any) => ({
                investorProfileId: String(p._id),
                name: p.name,
                userType: p.userType,
                pan: p.pan,
                dateOfBirth: p.dateOfBirth,
            }));

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, candidates });
    } catch (error) {
        next(error);
    }
}

export { CreateMember, GetMembersByParentId, GetMemberById, GetMembersByParentIdToken, UpdateMember, RequestPhotoUpload, ConfirmPhotoUpload, GetGuardianCandidates }