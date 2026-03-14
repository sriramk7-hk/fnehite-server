import express from "express"
import { GetTransactionsInvestor } from "../controller/transactions"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/transactions/investor/:investorid", GetTransactionsInvestor)
}

export default { WITH_TOKEN }