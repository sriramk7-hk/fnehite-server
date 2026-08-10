import DB from "../utils/db";
import paginate from "mongoose-paginate-v2"
import { z } from "zod";
import constants from "../constants";
import * as STATUS from "../enums/status";
import { GENDER } from "../enums/investormasters";
import { getUserInfoById } from "./users";

const mongoose = DB.getInstance();
const STATUS_VALUES = Object.values(STATUS.USER_MEMBER_STATUS)

const MembersSchema = new mongoose.Schema({
    clientId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    profileImage: { type: String },
    email: { type: String },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.USERS },
    status: {
        type: String,
        enum: STATUS_VALUES,
        default: STATUS.USER_MEMBER_STATUS.ACTIVE
    },

}, { timestamps: true })

MembersSchema.plugin(paginate)

const MembersModal = mongoose.model(constants.RELATIONAL_DB_NAMES.MEMBERS, MembersSchema);
export default MembersModal


export const createMember = async (member: Record<string, any>) => {
    let user = await getUserInfoById(member.parentId)
    member.clientId = user ? user.clientId : ""
    let _member = await MembersModal.create(member)
    return _member;
}

export const getAllMembers = async () => {
    let members = await MembersModal.find()
    return members;
}

export const getAllMembersByParentId = async (parentId: string) => {
    let members = await MembersModal.find({ parentId }).select('-__v -createdAt -updatedAt -parentId')
    return members;
}

export const getMemberInfoById = async (_id: string) => {
    let member = await MembersModal.findOne({ _id: DB.getObjectId(_id) })
    return member
}

export const updateMemberById = async (_id: string, member: Record<string, any>) => {
    let _member = await MembersModal.findByIdAndUpdate(_id, member, { new: true })
    return _member
}

const emptyToUndefined = (v: unknown) => (v === '' ? undefined : v);
const optionalString = () => z.preprocess(emptyToUndefined, z.string().optional());
const optionalEmail = () => z.preprocess(emptyToUndefined, z.string().email('Please provide a valid email format.').optional());
const optionalPhone = () => z.preprocess(emptyToUndefined, z.string().min(10, 'Please provide a valid mobile number.').optional());
const optionalPan = () => z.preprocess(emptyToUndefined, z.string().min(10, 'Please provide a valid PAN number.').optional());
const optionalAadhaar4 = () => z.preprocess(emptyToUndefined, z.string().length(4, 'Please provide the last four digits of your Aadhaar number.').optional());
const optionalGender = () => z.preprocess(emptyToUndefined, z.string().refine((v) => Object.values(GENDER).includes(v as any), { message: 'Please provide a valid gender.' }).optional());

export const CreateMemberValidateSchema = z.object({
    body: z.object({
        firstName: z.string().min(2, 'Please provide a valid first name.'),
        lastName: z.string().min(2, 'Please provide a valid last name.'),
        email: optionalEmail(),
        mobileNumber: optionalPhone(),
        birthday: z.string().min(10, 'Please provide a valid birthday.'),
        gender: optionalGender(),
        pan: optionalPan(),
        aadhaarLastFour: optionalAadhaar4(),
        emailVerificationToken: optionalString(),
        mobileVerificationToken: optionalString(),
        recordOnly: z.boolean().optional(),
        guardianInvestorProfileId: optionalString(),
        politicallyExposed: optionalString(),
        employmentStatus: optionalString(),
        occupation: optionalString(),
        wealthSource: optionalString(),
        annualIncome: optionalString(),
        nominee: z.object({
            name: optionalString(),
            relationship: optionalString(),
            dateOfBirth: optionalString(),
            pan: optionalString(),
            guardianName: optionalString(),
            guardianPan: optionalString(),
        }).optional(),
        address: z.object({
            addressLine1: z.string().min(2, 'Please provide a valid address line 1.'),
            addressLine2: z.string().optional(),
            city: z.string().min(2, 'Please provide a valid city.'),
            state: z.string().min(2, 'Please provide a valid state.'),
            country: z.string().min(2, 'Please provide a valid country.'),
            countryCode: z.string().min(2, 'Please provide a valid country code.'),
            postalCode: z.string().min(2, 'Please provide a valid postal code.'),
            natureOfAddress: z.string().optional(),
        }).optional()
    }).superRefine((data, ctx) => {
        if (data.recordOnly) {
            if (!data.guardianInvestorProfileId) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['guardianInvestorProfileId'], message: 'Please select a guardian for this minor.' });
            }
            return;
        }
        // KYC / FP flow — enforce the fields FP needs
        if (!data.email) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['email'], message: 'Please provide a valid email format.' });
        if (!data.mobileNumber) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['mobileNumber'], message: 'Please provide a valid mobile number.' });
        if (!data.gender) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['gender'], message: 'Please provide a valid gender.' });
        if (!data.pan) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['pan'], message: 'Please provide a valid PAN number.' });
        if (!data.aadhaarLastFour) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['aadhaarLastFour'], message: 'Please provide the last four digits of your Aadhaar number.' });
        if (!data.emailVerificationToken) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['emailVerificationToken'], message: 'Please verify your email address.' });
        if (!data.mobileVerificationToken) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['mobileVerificationToken'], message: 'Please verify your mobile number.' });
    }),
    query: z.object({}).optional(),
    params: z.object({}).optional(),
});