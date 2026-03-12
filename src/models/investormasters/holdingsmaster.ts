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

export const addToHolding = async (investorId: string, fundId: string, amount: number, units?: number) => {
    const invId = DB.getObjectId(investorId);
    const fId = DB.getObjectId(fundId);

    const update: any = { $inc: { investedAmount: amount } };
    if (typeof units === 'number') update.$inc.totalUnits = units;

    const res = await holdingsMasterModal.findOneAndUpdate(
        { investorId: invId, fundId: fId },
        update,
        { upsert: true, new: true }
    );
    return res;
}

export const removeFromHolding = async (investorId: string, fundId: string, amount: number, units?: number) => {
    const invId = DB.getObjectId(investorId);
    const fId = DB.getObjectId(fundId);

    const update: any = { $inc: { investedAmount: -Math.abs(amount) } };
    if (typeof units === 'number') update.$inc.totalUnits = -Math.abs(units);

    const res = await holdingsMasterModal.findOneAndUpdate(
        { investorId: invId, fundId: fId },
        update,
        { new: true }
    );
    return res;
}

export const deleteHolding = async (investorId: string, fundId: string) => {
    const invId = DB.getObjectId(investorId);
    const fId = DB.getObjectId(fundId);
    return await holdingsMasterModal.findOneAndDelete({ investorId: invId, fundId: fId });
}