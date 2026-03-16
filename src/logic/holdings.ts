

export const TransformRawHoldings = (rawHoldings: any) => {

    const totalPortfolioValue = rawHoldings.reduce((acc: any, curr: any) => {
        const amt = parseFloat(curr.investedAmount) || 0;
        return acc + amt;
    }, 0);

    return rawHoldings.map((holding: any) => {


        const amount = parseFloat(holding.investedAmount || holding.amount) || 0;
        
        const allocationPercentage = totalPortfolioValue > 0 
            ? parseFloat(((amount / totalPortfolioValue) * 100).toFixed(2)) 
            : 0;

        return {
            fund: holding.fundId.schemeName || '',
            isin: holding.fundId.isin || '',
            amcLogo: holding.fundId.amcId?.image || '',
            allocationPercentage: allocationPercentage,
            invested: holding.investedAmount || 0,
            currentValue: holding.currentValue || 0,
            percentageChange: 0,
            changeValue: 0,
            lastUpdated: holding.lastUpdatedDate || null,
        }
    })
    
}