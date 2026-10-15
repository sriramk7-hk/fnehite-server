import express from "express";
import { AuthorizeMandate, CancelMandate, CreateMandate, GetMandateById, GetMandatesByInvestorId } from "../controller/mandate";
import { PaymentAccess } from '../middleware/payment-access';
import { PaymentIdempotency } from '../middleware/payment-idempotency';

const WITH_TOKEN = (router: express.Router) => {
	router.post("/mandate/create", PaymentAccess, PaymentIdempotency, CreateMandate)
	router.get("/mandate/get/all/:investorId", PaymentAccess, GetMandatesByInvestorId)
	router.get("/mandate/get/:mandateId", PaymentAccess, GetMandateById)
	router.post("/mandate/authorize", PaymentAccess, PaymentIdempotency, AuthorizeMandate)
	router.post("/mandate/cancel/:mandateId", PaymentAccess, CancelMandate)
}

export default { WITH_TOKEN }
