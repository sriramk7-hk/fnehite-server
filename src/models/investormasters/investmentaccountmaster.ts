import DB from "../../utils/db";
import { INVESTOR_HOLDING_TYPE } from "../../enums/investormasters";
import constants from "../../constants";

const mongoose = DB.getInstance();

const InvestmentAccountMasterSchema = new mongoose.Schema({
  investaccountMasterId: { type: String, required: false, unique: true },
  investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
  holdingPattern: { type: String, required: false, default: INVESTOR_HOLDING_TYPE.SINGLE, enum: Object.values(INVESTOR_HOLDING_TYPE) },
  folioDefaults: {
    communicationAddress: { type: String, required: false },
    communicationEmail: { type: String, required: false },
    communicationPhone: { type: String, required: false },
    payoutBankAccount: { type: String, required: false },
    nominee1RelatedPartyId: { type: String, required: false },
    nominee1AllocationPercentage: { type: Number, required: false },
    nominee2RelatedPartyId: { type: String, required: false },
    nominee2AllocationPercentage: { type: Number, required: false },
    nominee3RelatedPartyId: { type: String, required: false },
    nominee3AllocationPercentage: { type: Number, required: false }
  },
}, { timestamps: true })

const InvestmentAccountMaster = mongoose.model(constants.RELATIONAL_DB_NAMES.INVESTMENT_ACCOUNT, InvestmentAccountMasterSchema);
export default InvestmentAccountMaster;

const createInvestmentAccountMaster = async (investmentAccountObj: Record<string, any>) => {
  let investmentAccount = await InvestmentAccountMaster.create(investmentAccountObj)
  return investmentAccount;
}

const getInvestmentAccountByInvestorProfile = async (investorProfileId: string) => {
  let investmentAccounts = await InvestmentAccountMaster.findOne({ investorProfileId })
  return investmentAccounts;
}

export const getInvestmentAccountsByInvestorProfileIds = async (investorProfileIds: string[]) => {
  let objIds = investorProfileIds.map((id: string) => DB.getObjectId(id))
  let investmentAccounts = await InvestmentAccountMaster.find({ investorProfileId: { $in: objIds } })
  return investmentAccounts;
}

const updateInvestmentAccountMaster = async (id: string, updateObj: Record<string, any>) => {
  let updated = await InvestmentAccountMaster.findOneAndUpdate({ _id: id }, { $set: updateObj }, { new: true });
  return updated;
}

export { createInvestmentAccountMaster, getInvestmentAccountByInvestorProfile, updateInvestmentAccountMaster }