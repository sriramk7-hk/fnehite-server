import DB from "../../utils/db";
import { INVESTOR_HOLDING_TYPE } from "../../enums/investormasters";

const mongoose = DB.getInstance();

const InvestmentAccountMasterSchema = new mongoose.Schema({
  investaccountMasterId: { type: String, required: false, unique: true },
  investorProfileId: { type: String, required: true },
  holdingPattern: { type: String, required: false, default: INVESTOR_HOLDING_TYPE.SINGLE, enum: Object.values(INVESTOR_HOLDING_TYPE) },
}, { timestamps: true })

const InvestmentAccountMaster = mongoose.model("investmentaccount", InvestmentAccountMasterSchema);
export default InvestmentAccountMaster;