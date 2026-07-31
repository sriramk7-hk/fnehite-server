import express from "express";
import HttpStatus from "http-status";
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import {
    CreateNomineeForInvestor,
    UpdateNomineeForInvestor,
    DeactivateNomineeById,
    ListNomineesForInvestor,
} from "../logic/nominees";

const IMMUTABLE_FIELDS = [
    "name",
    "relationship",
    "dateOfBirth",
    "pan",
    "guardianName",
    "guardianPan",
    "memberId",
    "investorProfileId",
];

const CreateNominee = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const b = req.body;
    const memberId = b.memberId as string;
    if (!memberId) {
        return next(new AppError("memberId is required.", HttpStatus.BAD_REQUEST));
    }

    const nominee = await CreateNomineeForInvestor(memberId, {
        name: b.name,
        relationship: b.relationship,
        dateOfBirth: b.dateOfBirth,
        pan: b.pan,
        email: b.email,
        mobileNumber: b.mobileNumber,
        idType: b.idType,
        addressSameAsSelf: b.addressSameAsSelf,
        guardianName: b.guardianName,
        guardianPan: b.guardianPan,
        slot: b.slot,
        allocationPercentage: b.allocationPercentage,
    });

    return res.status(HttpStatus.OK).send({ message: constants.SUCCESS, nominee });
};

const UpdateNominee = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const nomineeId = req.params.id as string;
    if (!nomineeId) return next(new AppError("Nominee id is required.", HttpStatus.BAD_REQUEST));

    const b = req.body;
    const offendingImmutable = IMMUTABLE_FIELDS.find((f) => b[f] !== undefined);
    if (offendingImmutable) {
        return next(new AppError(`Field '${offendingImmutable}' cannot be modified.`, HttpStatus.BAD_REQUEST));
    }

    const updated = await UpdateNomineeForInvestor(nomineeId, {
        slot: b.slot,
        allocationPercentage: b.allocationPercentage,
        email: b.email,
        mobileNumber: b.mobileNumber,
    });

    return res.status(HttpStatus.OK).send({ message: constants.SUCCESS, nominee: updated });
};

const GetNomineesByMember = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const memberId = req.params.memberId as string;
    if (!memberId) return next(new AppError("memberId is required.", HttpStatus.BAD_REQUEST));

    const nominees = await ListNomineesForInvestor(memberId);
    return res.status(HttpStatus.OK).send({ message: constants.SUCCESS, nominees });
};

const DeactivateNominee = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const nomineeId = req.params.id as string;
    if (!nomineeId) return next(new AppError("Nominee id is required.", HttpStatus.BAD_REQUEST));

    const nominee = await DeactivateNomineeById(nomineeId);
    return res.status(HttpStatus.OK).send({ message: constants.SUCCESS, nominee });
};

export { CreateNominee, UpdateNominee, GetNomineesByMember, DeactivateNominee };
