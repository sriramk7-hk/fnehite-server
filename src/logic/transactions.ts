


export const TransformRawTransactions = (rawTransactions: any) => {

    return rawTransactions.map((transaction: any) => ({
        fund: transaction?.fundId?.schemeName || '',
        amcLogo: transaction?.fundId?.amcId?.logo || '',
        amount: transaction?.amount || 0,
        transactionType: transaction?.transactionType || '',
        orderType: transaction?.orderId?.orderType || '',
        date: transaction?.placedAt || null,
        status: transaction?.status || '',
        paymentMethod: transaction?.paymentId?.paymentMethod || ''
    }))
    
}