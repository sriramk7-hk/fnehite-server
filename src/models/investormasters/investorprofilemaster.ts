import DB from "../../utils/db";
import { INVESTOR_TYPE, TAX_STATUS, POLITICALLY_EXPOSED, OCCUPATION, INCOME_SLAB, WEALTH_SOURCE } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const InvestorProfileSchema = new mongoose.Schema({
    investorProfileId: { type: String, required: false, unique: true },
    investoryType: { type: String, required: false, default: INVESTOR_TYPE },
    taxStatus: { type: String, required: true, enum: Object.values(TAX_STATUS) },
    name: { type: String, required: true },
    dateOfBirth: { type: Date, required: true, set: (d: any) => {
        if (d instanceof Date) {
            return d.toISOString().split('T')[0];
        } else {
            return d
        }
    } },
    occupation: { type: String, required: false, enum: Object.values(OCCUPATION) },
    pan: { type: String, required: false },
    guardianName: { type: String, required: false },
    guardianDateOfBirth: { type: String, required: false },
    guardianPan: { type: String, required: false },
    countryOfBirth: { type: String, required: false },
    placeOfBirth: { type: String, required: false },
    sourceOfWealth: { type: String, required: false, enum: Object.values(WEALTH_SOURCE) },
    incomeSlab: { type: String, required: false, enum: Object.values(INCOME_SLAB) },
    useDefaultTaxResidences: { type: Boolean, required: false },
    politicallyExposed: { type: String, required: false, enum: Object.values(POLITICALLY_EXPOSED) },
    ipAddress: { type: String, required: false },
    isPANVerified: { type: Boolean, required: false, default: false },
    isBankAccountVerified: { type: Boolean, required: false, default: false },
    isKycVerified: { type: Boolean, required: false, default: false },
}, { timestamps: true })

const investorProfileModal = mongoose.model('investorprofile', InvestorProfileSchema);
export default investorProfileModal;