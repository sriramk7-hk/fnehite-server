import express from "express"
import { GetTransactionsInvestor } from "../controller/transactions"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/holdings/investor/:investorid", GetTransactionsInvestor)
}

export default { WITH_TOKEN }