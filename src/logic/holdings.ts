

export const TransformRawHoldings = (rawHoldings: any) => {

    return rawHoldings.map((holding: any) => ({
        fund: holding?.fundId?.schemeName || '',
        amcLogo: holding?.fundId?.amcId?.logo || '',
        invested: holding?.investedAmount || 0,
        percentageChange: 0,
        changeValue: 0
    }))
    
}