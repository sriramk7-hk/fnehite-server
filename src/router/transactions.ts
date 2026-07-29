import express from "express"
import { GetTransactionsInvestor, GetTransactionsByFund } from "../controller/transactions"
import { CatchAsync } from "../utils/error-handler"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/transactions/investor/:investorid", GetTransactionsInvestor)
    router.get("/get/transactions/investor/:investorid/fund/:isin", CatchAsync(GetTransactionsByFund))
}

export default { WITH_TOKEN }