import { SyncSchemeWiseReturns } from "../utils/investment/reports";


export const TransformRawHoldings = async (rawHoldings: any, investorId: string) => {
    const totalPortfolioValue = rawHoldings.reduce((acc: any, curr: any) => {
        const amt = parseFloat(curr.investedAmount) || 0;
        return acc + amt;
    }, 0);

    const schemeWiseReports = await SyncSchemeWiseReturns(investorId)

    return rawHoldings.map((holding: any) => {
        const amount = parseFloat(holding.investedAmount || holding.amount) || 0;

        const allocationPercentage = totalPortfolioValue > 0
            ? parseFloat(((amount / totalPortfolioValue) * 100).toFixed(2))
            : 0;
        let report = schemeWiseReports.find((val: any) => val.isin === holding.fundId.isin)

        return {
            fund: holding.fundId.schemeName || '',
            isin: holding.fundId.isin || '',
            category: (holding.fundId.category || '').toUpperCase(),
            subCategory: (holding.fundId.subCategory || '').toUpperCase(),
            amcLogo: holding.fundId.amcId?.image || '',
            allocationPercentage: allocationPercentage,
            invested: report?.investedAmount || 0,
            currentValue: report?.currentValue || 0,
            percentageChange: report?.absoluteReturn || 0,
            changeValue: report?.unrealizedGain || 0,
            lastUpdated: holding.lastUpdatedDate || null,
        }
    })

}