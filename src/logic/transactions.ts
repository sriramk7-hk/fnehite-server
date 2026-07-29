
import { TRANSACTION_TYPE } from "../enums/transaction"



export const TransformRawTransactions = (rawTransactions: any) => {

    return rawTransactions.map((transaction: any) => {

        return {
            fund: transaction.fundId?.schemeName || '',
            amcLogo: transaction?.fundId?.amcId?.image || '',
            amount: parseFloat(transaction.amount) || 0,
            units: parseFloat(transaction.units) || 0,
            nav: parseFloat(transaction.nav) || 0,
            orderType: transaction?.orderId?.orderType || '',
            date: transaction.placedAt || null,
            status: transaction.status || '',
            isBuy: transaction.transactionType === TRANSACTION_TYPE.BUY,
            paymentMethod: transaction?.paymentId?.paymentMethod || ''
        }
    })

}