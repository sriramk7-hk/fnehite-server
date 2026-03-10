import express from "express"
import { GetInvestors } from "../controller/investor"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/investors", GetInvestors)
}

export default { WITH_TOKEN }