import DB from "../../utils/db";
import { TYPE_OF_BANK_ACCOUNT } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const BankAccountMasterSchema = new mongoose.Schema({
    bankAccountMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: String, required: true },
    primaryAccountHolderName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    typeOfAccount: { type: String, required: true, enum: Object.values(TYPE_OF_BANK_ACCOUNT) },
    ifscCode: { type: String, required: true },
    bankName: { type: String, required: false },
    branchName: { type: String, required: false },
    branchAddress: { type: String, required: false },
    branchContactNumber: { type: String, required: false },
    branchCity: { type: String, required: false },
    branchState: { type: String, required: false },
    branchDistrict: { type: String, required: false },
    cancelledCheque: { type: String, required: false },
    isVerified: { type: Boolean, required: false, default: false },
}, { timestamps: true })

const bankAccountMasterModal = mongoose.model('bankaccount', BankAccountMasterSchema);
export default bankAccountMasterModal;