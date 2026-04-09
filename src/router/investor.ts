import express from "express"
import { GetInvestors, GetStats, GetInvestorProfileCompletionStatus } from "../controller/investor"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/investors", GetInvestors)
    router.get("/get/stats", GetStats)
    router.get("/get/investor/profile/completion/:investorId", GetInvestorProfileCompletionStatus)
}

export default { WITH_TOKEN }