import express from "express"
import { GetHoldingsInvestor } from "../controller/holding"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/holdings/investor/:investorid", GetHoldingsInvestor)
}

export default { WITH_TOKEN }