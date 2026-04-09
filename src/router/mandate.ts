import express from "express"
import { CreateMandate, GetMandatesByInvestorId, GetMandateById, AuthorizeMandate, CancelMandate } from "../controller/mandate"

const WITH_TOKEN = (router: express.Router) => {
	router.post("/mandate/create", CreateMandate)
	router.get("/mandate/get/all/:investorId", GetMandatesByInvestorId)
	router.get("/mandate/get/:mandateId", GetMandateById)
	router.post("/mandate/authorize", AuthorizeMandate)
	router.post("/mandate/cancel/:mandateId", CancelMandate)
}

export default { WITH_TOKEN }
