import DB from "../utils/db";
import * as STATUS from "../enums/status";
import paginate from "mongoose-paginate-v2"
import { z } from "zod";
import { PASSWORD_VALIDATION } from "../middleware/zod-validate";
import constants from "../constants";
import { GENDER } from "../enums/investormasters";
import { generateClientId } from "../utils/util";

const mongoose = DB.getInstance();
const STATUS_VALUES = Object.values(STATUS.USER_MEMBER_STATUS)

const ObjectId = mongoose.Schema.Types.ObjectId;

const UserSchema = new mongoose.Schema({
    clientId: { type: String, unique: true, index: true, default: generateClientId },
    userName: { type: String, required: true },
    profileImage: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.MEDIA },
    email: { type: String, required: true },
    status: { type: String, enum: STATUS_VALUES, default: STATUS.USER_MEMBER_STATUS.ACTIVE },
}, { timestamps: true })

UserSchema.plugin(paginate)

const UserModal = mongoose.model(constants.RELATIONAL_DB_NAMES.USERS, UserSchema);
export default UserModal

export const createUser = async (user: Record<string, any>) => {
    let _user = await UserModal.create(user)
    return _user;
}

export const getUserByEmail = async (email: string) => {
    let user = await UserModal.findOne({ email })
    return user
}

export const getAllUsers = async () => {
    let user = await UserModal.find()
    return user
}

export const getUserInfoById = async (_id: string) => {
    let user = await UserModal.findOne({ _id: DB.getObjectId(_id) })
    return user
}

export const updateUserById = async (_id: string, user: Record<string, any>) => {
    let _user = await UserModal.findByIdAndUpdate(_id, user, { new: true })
    return _user
}

export const CreateUserValidateSchema = z.object({
    body: z.object({
        firstName: z.string().min(2, 'Please provide a valid first name.'),
        lastName: z.string().min(2, 'Please provide a valid last name.'),
        email: z.string().email('Please provide a valid email format.'),
        mobileNumber: z.string().min(10, 'Please provide a valid mobile number.'),
        birthday: z.string().min(10, 'Please provide a valid birthday.'),
        gender: z.string().refine((v) => Object.values(GENDER).includes(v as any), { message: 'Please provide a valid gender.' }),
        employmentStatus: z.string().min(2, 'Please provide a valid employment status.'),
        occupation: z.string().min(2, 'Please provide a valid occupation.'),
        wealthSource: z.string().min(2, 'Please provide a valid wealth source.'),
        annualIncome: z.string().min(2, 'Please provide a valid annual income.'),
        politicallyExposed: z.string().min(2, 'Please provide a valid politically exposed status.'),
        investingExperience: z.string().min(2, 'Please provide a valid investing experience.'),
        investingTimeline: z.string().min(2, 'Please provide a valid investing timeline.'),
        riskTolerance: z.string().min(2, 'Please provide a valid risk tolerance.'),
        pan: z.string().min(10, 'Please provide a valid PAN number.'),
        aadhaarLastFour: z.string().length(4, 'Please provide the last four digits of your Aadhaar number.'),
        password: PASSWORD_VALIDATION,
        emailVerificationToken: z.string().min(1, 'Please verify your email address.'),
        mobileVerificationToken: z.string().min(1, 'Please verify your mobile number.'),
        bank: z.object({
            primaryAccountHolderName: z.string().min(2, 'Please provide a valid account holder name.'),
            accountNumber: z.string().min(2, 'Please provide a valid account number.'),
            ifscCode: z.string().min(2, 'Please provide a valid IFSC code.'),
            bankName: z.string().optional(),
            branchName: z.string().optional(),
        }),
        address: z.object({
            addressLine1: z.string().min(2, 'Please provide a valid address line 1.'),
            addressLine2: z.string().optional(),
            city: z.string().min(2, 'Please provide a valid city.'),
            state: z.string().min(2, 'Please provide a valid state.'),
            country: z.string().min(2, 'Please provide a valid country.'),
            countryCode: z.string().min(2, 'Please provide a valid country code.'),
            postalCode: z.string().min(2, 'Please provide a valid postal code.'),
            natureOfAddress: z.string().optional(),
        })
    }),
    query: z.object({}).optional(),
    params: z.object({}).optional(),
});

export type CreateUserSchemaType = z.infer<typeof CreateUserValidateSchema>;