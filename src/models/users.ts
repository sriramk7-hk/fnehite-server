import DB from "../utils/db";
import * as STATUS from "../enums/status";
import paginate from "mongoose-paginate-v2"
import { z } from "zod";
import { PASSWORD_VALIDATION } from "../middleware/zod-validate";
import constants from "../constants";

const mongoose = DB.getInstance();
const STATUS_VALUES = Object.values(STATUS.USER_MEMBER_STATUS)

const UserSchema = new mongoose.Schema({
    userName: { type: String, required: true },
    profileImage: { type: String },
    email: { type: String, required: true },
    status: { type: String, enum: STATUS_VALUES, default: STATUS.USER_MEMBER_STATUS.ACTIVE },
    identificationDocument: {
        aadharNumber: String
    }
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

export const CreateUserValidateSchema = z.object({
  body: z.object({ 
    userName: z.string().min(5, 'Please provide valid Username.'),
    email: z.email('Please provide a valid email format.'),
    password: PASSWORD_VALIDATION
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export type CreateUserSchemaType = z.infer<typeof CreateUserValidateSchema>;