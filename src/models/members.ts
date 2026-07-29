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

export const CreateMemberValidateSchema = z.object({
    body: z.object({
        firstName: z.string().min(2, 'Please provide a valid first name.'),
        lastName: z.string().min(2, 'Please provide a valid last name.'),
        email: z.string().email('Please provide a valid email format.'),
        mobileNumber: z.string().min(10, 'Please provide a valid mobile number.'),
        birthday: z.string().min(10, 'Please provide a valid birthday.'),
        gender: z.string().refine((v) => Object.values(GENDER).includes(v as any), { message: 'Please provide a valid gender.' }),
        pan: z.string().min(10, 'Please provide a valid PAN number.'),
        aadhaarLastFour: z.string().length(4, 'Please provide the last four digits of your Aadhaar number.'),
        emailVerificationToken: z.string().min(1, 'Please verify your email address.'),
        mobileVerificationToken: z.string().min(1, 'Please verify your mobile number.'),
        politicallyExposed: z.string().min(0, 'Please provide a valid politically exposed.'),
        employmentStatus: z.string().min(0, 'Please provide a valid employment status.'),
        occupation: z.string().min(0, 'Please provide a valid occupation.'),
        wealthSource: z.string().min(0, 'Please provide a valid wealth source.'),
        annualIncome: z.string().min(0, 'Please provide a valid annual income.'),
        nominee: z.object({
            name: z.string().min(0, 'Please provide a valid name.').optional(),
            relationship: z.string().min(0, 'Please provide a valid relationship.').optional(),
            dateOfBirth: z.string().min(0, 'Please provide a valid date of birth.').optional(),
            pan: z.string().min(0, 'Please provide a valid PAN number.').optional(),
            guardianName: z.string().min(0, 'Please provide a valid guardian name.').optional(),
            guardianPan: z.string().min(0, 'Please provide a valid guardian PAN number.').optional(),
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
    }),
    query: z.object({}).optional(),
    params: z.object({}).optional(),
});