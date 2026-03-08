import { hashPassword } from "../utils/password"
import DB from "../utils/db";
import z from "zod"
import { PASSWORD_VALIDATION } from "../middleware/zod-validate";
import constants from "../constants";

const mongoose = DB.getInstance();



const AuthorisationSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    password: { type: String, required: true },
    profileId: { type: String, ref: constants.RELATIONAL_DB_NAMES.PROFILES },
    refereshToken: { type: String },
    userType: { type: String, enum: [constants.RELATIONAL_DB_NAMES.USERS, constants.RELATIONAL_DB_NAMES.MEMBERS], required: true },
    userInfo: { type: mongoose.Schema.Types.ObjectId, refPath: 'userType', required: true }
}, { timestamps: true })

AuthorisationSchema.pre("save", async function save(next) {
  var user = this;

    if (!user.isModified('password')) return next();
    try {
      user.password = await hashPassword(user.password)
      return next();
    } catch(error: any) {
      return next(error)
    }
});

const authorisationModal = mongoose.model('authorisation', AuthorisationSchema);
export default authorisationModal

export const createAuthorisation = async (values: Record<string, any>) => {
    let authorisation = await authorisationModal.create(values)
    return authorisation;
}

export const getByUserID = async (userId: String) => {
    let user = await authorisationModal.findOne({ userId }).populate("userInfo")
    return user
}

export const getUserInfoByAuthId = async (_id: string) => {
    let user = await authorisationModal.findOne({ _id }).populate("userInfo").select('-__v -createdAt -updatedAt -_id -password -refereshToken -userId -profileId')
    return user
}

export const LoginValidateSchema = z.object({
  body: z.object({ 
    userId: z.string().min(5, 'Please provide valid Username.').refine((val) => val.trim().length > 0, 'Username cannot be empty or whitespace only.'),
    password: PASSWORD_VALIDATION
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export type LoginValidateSchemaType = z.infer<typeof LoginValidateSchema>;