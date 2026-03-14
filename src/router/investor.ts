import express from "express"
import { GetInvestors, GetStats } from "../controller/investor"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/investors", GetInvestors)
    router.get("/get/stats", GetStats)
}

export default { WITH_TOKEN }