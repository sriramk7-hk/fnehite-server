import DB from "../../utils/db";
import { INVESTOR_TYPE, TAX_STATUS, POLITICALLY_EXPOSED, EMPLOYMENT_STATUS, INVESTING_EXPERIENCE, OCCUPATION, INCOME_SLAB, WEALTH_SOURCE, INVESTING_TIME_LINE, RISK_TOLERANCE } from "../../enums/investormasters";
import constants from "../../constants";
import { formatISODate } from "../../utils/util";
import MembersModal from "../members"
import UserModal from "../users";
import members from "../members";

const mongoose = DB.getInstance();

const InvestorProfileSchema = new mongoose.Schema({
    investorProfileId: { type: String, required: false, unique: true, sparse: true },
    investoryType: { type: String, required: false, default: INVESTOR_TYPE },
    taxStatus: { type: String, required: false, enum: Object.values(TAX_STATUS), default: TAX_STATUS.RESIDENT_INDIVIDUAL },
    isMinor: { type: Boolean, required: false, default: false },
    recordOnly: { type: Boolean, required: false, default: false, index: true },
    guardianInvestorProfileId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, required: false, index: true },
    lastReconciledAt: { type: Date, required: false },
    name: { type: String, required: true },
    dateOfBirth: { type: Date, required: true, set: (d: any) => d instanceof Date ? formatISODate(d) : d },
    userType: { type: String, enum: [constants.RELATIONAL_DB_NAMES.USERS, constants.RELATIONAL_DB_NAMES.MEMBERS], required: true },
    userInfo: { type: mongoose.Schema.Types.ObjectId, refPath: 'userType', required: true },
    occupation: { type: String, required: false, enum: Object.values(OCCUPATION) },
    pan: { type: String, required: false },
    guardianName: { type: String, required: false },
    guardianDateOfBirth: { type: String, required: false },
    guardianPan: { type: String, required: false },
    countryOfBirth: { type: String, required: false },
    placeOfBirth: { type: String, required: false },
    investingTimeline: { type: String, required: false, enum: Object.values(INVESTING_TIME_LINE) },
    riskTolerance: { type: String, required: false, enum: Object.values(RISK_TOLERANCE) },
    investingExperience: { type: String, required: false, enum: Object.values(INVESTING_EXPERIENCE) },
    employmentStatus: { type: String, required: false, enum: Object.values(EMPLOYMENT_STATUS) },
    sourceOfWealth: { type: String, required: false, enum: Object.values(WEALTH_SOURCE) },
    incomeSlab: { type: String, required: false, enum: Object.values(INCOME_SLAB) },
    useDefaultTaxResidences: { type: Boolean, required: false },
    politicallyExposed: { type: String, required: false, enum: Object.values(POLITICALLY_EXPOSED) },
    ipAddress: { type: String, required: false },
    isPANVerified: { type: Boolean, required: false, default: false },
    isBankAccountVerified: { type: Boolean, required: false, default: false },
    isKycVerified: { type: Boolean, required: false, default: false }, // Updated manually in the database for now until BFF is implemented
    nominee1: {
        relatedPartyId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.RELATED_PARTIES },
        share: { type: Number, required: false }
    },
    nominee2: {
        relatedPartyId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.RELATED_PARTIES },
        share: { type: Number, required: false }
    },
    nominee3: {
        relatedPartyId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.RELATED_PARTIES },
        share: { type: Number, required: false }
    },
    profilePhoto: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.MEDIA, required: false }
}, { timestamps: true })

const investorProfileModal = mongoose.model(constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, InvestorProfileSchema);
export default investorProfileModal;

export const createProfile = async (profileObj: Record<string, any>) => {
    let profile = await investorProfileModal.create(profileObj)
    return profile;
}

export const getProfileByUserId = async (userId: string) => {
    let profile = await investorProfileModal.findOne({ userInfo: DB.getObjectId(userId) })
    return profile;
}

export const getProfileById = async (id: string) => {
    let profile = await investorProfileModal.findOne({ _id: DB.getObjectId(id) })
    return profile;
}

export const getInvestorProfilesByClientId = async (clientId: string) => {
    let users = await UserModal.find({ clientId: clientId })
    let userIds = users.map(user => user._id)
    let members = await MembersModal.find({ clientId: clientId })
    let memberIds = members.map(member => member._id)
    let investorProfileIds = [userIds, memberIds].flat()

    let investorProfiles = await investorProfileModal.find({ userInfo: { $in: investorProfileIds } }).populate({
        path: "userInfo"
    })
    return investorProfiles;
}

export const getInvestorProfiles = async (id: string) => {
    let user = await UserModal.findOne({ _id: id })
    let members = await MembersModal.find({ parentId: id })

    let investorIds = [user ? user._id : null, ...members.map(member => member._id)].filter((val) => val !== null);
    let investors = await investorProfileModal.find({ userInfo: { $in: investorIds } }).populate({ path: "userInfo" })

    return [...investors]
}

export const updateProfileById = async (id: string, updateObj: Record<string, any>) => {
    let profile = await investorProfileModal.findByIdAndUpdate(id, updateObj, { new: true })
    return profile;
}