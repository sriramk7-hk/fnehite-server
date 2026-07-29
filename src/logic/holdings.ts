import { SyncSchemeWiseReturns } from "../utils/investment/reports";
import { getGoalsByInvestorId } from "../models/investormasters/goalmaster";
import { getOrdersLinkedWithGoals } from "../models/transactionmasters/ordermaster";

export const TransformRawHoldings = async (rawHoldings: any, investorId: string) => {
    const totalPortfolioValue = rawHoldings.reduce((acc: any, curr: any) => {
        const amt = parseFloat(curr.investedAmount) || 0;
        return acc + amt;
    }, 0);

    const [schemeWiseReports, goals] = await Promise.all([
        SyncSchemeWiseReturns(investorId),
        getGoalsByInvestorId(investorId)
    ]);

    // Fetch all orders linked with these goals to find the mapping between ISIN and Goal
    const linkedOrders = await getOrdersLinkedWithGoals(goals.map(g => String(g._id)));

    // Create a map of ISIN -> GoalName
    const isinGoalMap = new Map();
    linkedOrders.forEach((order: any) => {
        const goal = goals.find(g => String(g._id) === String(order.goalId));
        if (goal && order.items && order.items.length > 0) {
            order.items.forEach((item: any) => {
                if (item.fundId && item.fundId.isin) {
                    isinGoalMap.set(item.fundId.isin, goal.goalName);
                }
            });
        }
    });

    return rawHoldings.map((holding: any) => {
        const amount = parseFloat(holding.investedAmount || holding.amount) || 0;
        const isin = holding.fundId.isin || '';

        const allocationPercentage = totalPortfolioValue > 0
            ? parseFloat(((amount / totalPortfolioValue) * 100).toFixed(2))
            : 0;
        let report = schemeWiseReports.find((val: any) => val.isin === isin)

        return {
            fund: holding.fundId.schemeName || '',
            isin: isin,
            category: (holding.fundId.category || '').toUpperCase(),
            subCategory: (holding.fundId.subCategory || '').toUpperCase(),
            logo: holding.fundId.amcId?.image || '',
            allocationPercentage: allocationPercentage,
            invested: report?.investedAmount || 0,
            currentValue: report?.currentValue || 0,
            percentageChange: report?.absoluteReturn || 0,
            changeValue: report?.unrealizedGain || 0,
            lastUpdated: holding.lastUpdatedDate || null,
            isLinkedToGoal: isinGoalMap.has(isin),
            goalName: isinGoalMap.get(isin) || '',
            folioNumber: holding.folios?.[0]?.folioNumber || '',
            totalUnits: holding.totalUnits || 0,
            averageNav: holding.averageNav || 0,
        }
    })

}