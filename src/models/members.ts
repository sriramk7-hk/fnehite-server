import DB from "../utils/db";
import paginate from "mongoose-paginate-v2"
import { z } from "zod";
import constants from "../constants";
import * as STATUS from "../enums/status";

const mongoose = DB.getInstance();
const STATUS_VALUES = Object.values(STATUS.USER_MEMBER_STATUS)

const MembersSchema = new mongoose.Schema({
    userName: { type: String, required: true },
    profileImage: { type: String },
    email: { type: String },
    parentId: { type: String },
    status: { 
        type: String,
        enum: STATUS_VALUES,
        default: STATUS.USER_MEMBER_STATUS.ACTIVE
    },
    identificationDocument: {
        aadharNumber: String
    }
    
}, { timestamps: true })

MembersSchema.plugin(paginate)

const MembersModal = mongoose.model(constants.RELATIONAL_DB_NAMES.MEMBERS, MembersSchema);
export default MembersModal


export const createMember = async (member: Record<string, any>) => {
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

export const CreateMemberValidateSchema = z.object({
  body: z.object({ 
    userName: z.string().min(5, 'Please provide valid Username.'),
    email: z.email('Please provide a valid email format.').optional()
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});