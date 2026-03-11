import DB from "../../utils/db";
import constants from "../../constants";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const HoldingsMasterSchema = new mongoose.Schema({
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, index: true },
    fundId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, index: true },
    
    // Aggregated Data
    totalUnits: { type: Number, default: 0 },
    investedAmount: { type: Number, default: 0 }, // Sum of all BUY amounts - SELL amounts
    averageNav: { type: Number, default: 0 },
    
    // Metadata for the UI
    lastUpdatedNav: Number,
    lastNavDate: Date,

}, { timestamps: true })

const holdingsMasterModal = mongoose.model(constants.RELATIONAL_DB_NAMES.HOLDINGS, HoldingsMasterSchema);
export default holdingsMasterModal;