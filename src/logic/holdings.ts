import { SyncSchemeWiseReturns } from "../utils/investment/reports";
import { getGoalsByInvestorId } from "../models/investormasters/goalmaster";
import { getOrdersLinkedWithGoals } from "../models/transactionmasters/ordermaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { computeRecordOnlyKPIs } from "./record-only-kpis";

export const TransformRawHoldings = async (rawHoldings: any, investorId: string) => {
    const totalPortfolioValue = rawHoldings.reduce((acc: any, curr: any) => {
        const amt = parseFloat(curr.investedAmount) || 0;
        return acc + amt;
    }, 0);

    const investorProfile = await getProfileById(investorId);
    const isRecordOnly = investorProfile?.recordOnly === true;

    // For record-only minors, KPIs are derived from local Holdings/Transactions × guardian's NAV.
    // For everyone else, use the FP-side scheme-wise report.
    let perIsinKPIs = new Map<string, { investedAmount: number; currentValue: number; unrealizedGain: number; absoluteReturn: number; }>();
    let goals: any[] = [];

    if (isRecordOnly) {
        const [kpis, gs] = await Promise.all([
            computeRecordOnlyKPIs(investorId),
            getGoalsByInvestorId(investorId),
        ]);
        goals = gs;
        for (const s of kpis.schemes) {
            perIsinKPIs.set(s.isin, {
                investedAmount: s.investedAmount,
                currentValue: s.currentValue,
                unrealizedGain: s.unrealizedGain,
                absoluteReturn: s.absoluteReturn,
            });
        }
    } else {
        const [schemeWiseReports, gs] = await Promise.all([
            SyncSchemeWiseReturns(investorId),
            getGoalsByInvestorId(investorId),
        ]);
        goals = gs;
        for (const r of schemeWiseReports || []) {
            if (r?.isin) {
                perIsinKPIs.set(r.isin, {
                    investedAmount: Number(r.investedAmount || 0),
                    currentValue: Number(r.currentValue || 0),
                    unrealizedGain: Number(r.unrealizedGain || 0),
                    absoluteReturn: Number(r.absoluteReturn || 0),
                });
            }
        }
    }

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
        const report = perIsinKPIs.get(isin);

        return {
            fund: holding.fundId.schemeName || '',
            isin: isin,
            category: (holding.fundId.category || '').toUpperCase(),
            subCategory: (holding.fundId.subCategory || '').toUpperCase(),
            logo: holding.fundId.amcId?.image || '',
            allocationPercentage: allocationPercentage,
            invested: isRecordOnly ? amount : (report?.investedAmount || 0),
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