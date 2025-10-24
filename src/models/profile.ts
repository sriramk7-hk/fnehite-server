import DB from "../utils/db";
import paginate from "mongoose-paginate-v2"
import { z } from "zod";
import constants from "../constants";

const mongoose = DB.getInstance();

const ProfileSchema = new mongoose.Schema({
    profile: { type: String, required: true },
    active: { type: Boolean, default: true },
    roles: { type: Array, required: true }
    
}, { timestamps: true })

ProfileSchema.plugin(paginate)

const ProfileModal = mongoose.model(constants.RELATIONAL_DB_NAMES.PROFILES, ProfileSchema);
export default ProfileModal


export const createProfile = async (profile: Record<string, any>) => {
    let _profile = await ProfileModal.create(profile)
    return _profile;
}
