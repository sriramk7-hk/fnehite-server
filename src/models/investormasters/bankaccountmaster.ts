import DB from "../../utils/db";
import { TYPE_OF_BANK_ACCOUNT } from "../../enums/investormasters";
import z from "zod";
import constants from "../../constants"

const mongoose = DB.getInstance();

const BankAccountMasterSchema = new mongoose.Schema({
    bankAccountMasterId: { type: String, required: false, unique: true },
    oldBankAccountMasterId: { type: Number, required: false },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    primaryAccountHolderName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    typeOfAccount: { type: String, required: false, enum: Object.values(TYPE_OF_BANK_ACCOUNT), default: TYPE_OF_BANK_ACCOUNT.SAVINGS },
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
    isPrimary: { type: Boolean, required: false, default: false },
}, { timestamps: true })

const bankAccountMasterModal = mongoose.model(constants.RELATIONAL_DB_NAMES.BANK_ACCOUNTS, BankAccountMasterSchema);
export default bankAccountMasterModal;

export const CreateBankAccountValidateSchema = z.object({
  body: z.object({
    investorprofileId: z.string().min(2, 'Please provide a valid investor profile ID.'),
    bankaccountObj: z.object({
        primaryAccountHolderName: z.string().min(2, 'Please provide a valid account holder name.'),
        accountNumber: z.string().min(2, 'Please provide a valid account number.'),
        ifscCode: z.string().min(2, 'Please provide a valid IFSC code.'),
        bankName: z.string().min(2, 'Please provide a valid bank name.'),
        branchName: z.string().min(2, 'Please provide a valid branch name.')
    })
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});


async function createBankAccountMaster(bankAccountObj: Record<string, any>) {
    let bankAccount = await bankAccountMasterModal.create(bankAccountObj)
    return bankAccount;
}

async function getBankAccounts() {
    let bankAccounts = await bankAccountMasterModal.find({ })
    return bankAccounts;
}

async function getBankAccountById(id: string) {
    let IdObj = DB.getObjectId(id);
    let bankAccount = await bankAccountMasterModal.findOne({ _id: IdObj })
    return bankAccount;
}

async function getOneBankAccountByInvestorProfile(investorProfileId: string) {
    let IdObj = DB.getObjectId(investorProfileId);
    let bankAccount = await bankAccountMasterModal.findOne({ investorProfileId: IdObj })
    return bankAccount;
}

async function getBankAccountsByInvestorProfile(investorProfileId: string) {
    let IdObj = DB.getObjectId(investorProfileId);
    let bankAccounts = await bankAccountMasterModal.find({ investorProfileId: IdObj })
    return bankAccounts;
}

async function getBankAccountByMasterId(bankAccountMasterId: string) {
    let bankAccount = await bankAccountMasterModal.findOne({ bankAccountMasterId })
    return bankAccount;
}

async function updateBankAccountMaster(bankId: string, updateObj: Record<string, any>) {
    let IdObj = DB.getObjectId(bankId);
    let updatedBankAccount = await bankAccountMasterModal.findOneAndUpdate({ _id: IdObj }, updateObj, { new: true })
    return updatedBankAccount;
}

export { createBankAccountMaster, getBankAccountsByInvestorProfile, getOneBankAccountByInvestorProfile, getBankAccountById, updateBankAccountMaster, getBankAccounts, getBankAccountByMasterId };