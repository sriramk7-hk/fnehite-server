import DB from "../../utils/db";
import constants from "../../constants";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const HoldingsMasterSchema = new mongoose.Schema({
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, index: true },
    fundId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, index: true },
    folios: [{
        folioNumber: { type: String },
        amount: { type: Number }
    }],
    // Aggregated Data
    totalUnits: { type: Number, default: 0 },
    investedAmount: { type: Number, default: 0 }, // Sum of all BUY amounts - SELL amounts
    averageNav: { type: Number, default: 0 },
    
    
    lastUpdatedDate: Date,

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
    // If after update the holding has zero or negative invested amount and zero or no units, delete the holding
    if (res) {
        const invested = (res.investedAmount ?? 0);
        const totalUnits = (res.totalUnits ?? 0);
        if (invested <= 0 && totalUnits <= 0) {
            return await deleteHolding(investorId, fundId);
        }
    }

    return res;
}

export const deleteHolding = async (investorId: string, fundId: string) => {
    const invId = DB.getObjectId(investorId);
    const fId = DB.getObjectId(fundId);
    return await holdingsMasterModal.findOneAndDelete({ investorId: invId, fundId: fId });
}

export const getHoldingsByInvestorId = async (investorId: string) => {
    let holdings = await holdingsMasterModal.find({ investorId: DB.getObjectId(investorId) }).populate({
        path: "fundId",
        populate: {
            path: "amcId"
        }
    })
    return holdings;
}

export const updateHoldingsFolio = async (fundId: string, investorId: string, folio: string, amount: number) => {
    let holdings = await holdingsMasterModal.findOneAndUpdate(
        { fundId: DB.getObjectId(fundId), investorId: DB.getObjectId(investorId) }, 
        { 
            $push: { 
                folios: { 
                    folioNumber: folio, 
                    amount: amount 
                } 
            } 
        },
        { new: true, upsert: true }
    )
}

/**
 * Sums investment data across multiple investor profiles.
 * @param investorIds - Array of investorProfile ObjectIds
 * @param group - If true, returns an array of totals per profile. If false, returns a single global total.
 */
export const getTotalInvestmentByInvestorIds = async (investorIds: typeof ObjectId[], group: boolean = false) => {
    const pipeline: any[] = [
        {
            $match: {
                investorId: { $in: investorIds }
            }
        },
        {
            $group: {
                _id: group ? "$investorId" : null,
                totalInvested: { $sum: "$investedAmount" },
                totalFunds: { $count: {} }
            }
        },
        {
            $project: {
                _id: 0,
                investorId: group ? "$_id" : { $literal: "TOTAL" },
                totalInvested: 1,
                totalFunds: 1
            }
        }
    ];

    const results = await holdingsMasterModal.aggregate(pipeline);

    if (!group) {
        return results.length > 0 ? results[0] : { totalInvested: 0, totalFunds: 0 };
    }

    return results;
};

/**
 * Allocates a redemption amount across multiple folios.
 * @returns Array of folios and amounts to redeem, or empty array if total balance is insufficient.
 */
export async function allocateRedemptionAcrossFolios( investorId: string, fundId: string, requestedAmount: number ) {
  // 1. Fetch the Holding document
  const holding = await holdingsMasterModal.findOne({ investorId: DB.getObjectId(investorId), fundId: DB.getObjectId(fundId) }).lean();

  if (!holding || !holding.folios) return [];

  let remainingToRedeem = requestedAmount;
  const allocation: any = [];

  // 2. Iterate through folios to satisfy the amount
  for (const folio of holding.folios) {
    if (remainingToRedeem <= 0) break;

    const availableInFolio = folio?.amount || 0;

    if (availableInFolio > 0) {
      const amountFromThisFolio = Math.min(availableInFolio, remainingToRedeem);

      allocation.push({
        folioNumber: folio.folioNumber,
        amountToRedeem: amountFromThisFolio
      });

      remainingToRedeem -= amountFromThisFolio;
    }
  }

  if (remainingToRedeem > 0) {
    console.error("Insufficient total balance across all folios.");
    return [];
  }

  return allocation;
}