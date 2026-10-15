import express from "express";
import { ReceivePaymentEvent } from '../logic/payment-events';
import { VerifyFPSignatureWebhook } from "../middleware/verify-webhook";
import { HandleWebhookEventRedemption } from "./redemptions";


// ACTUAL WEBHOOK URLS ARE CONFIGURED IN FP CONSTANTS FILE
export const InitializeWebhooks = (): express.Router => {
    const router = express.Router()
    router.post("/mandate", VerifyFPSignatureWebhook, ReceivePaymentEvent)
    router.post("/purchase", VerifyFPSignatureWebhook, ReceivePaymentEvent)
    router.post("/payment", VerifyFPSignatureWebhook, ReceivePaymentEvent)
    router.post("/redemption", VerifyFPSignatureWebhook, HandleWebhookEventRedemption)
    router.post("/purchaseplan", VerifyFPSignatureWebhook, ReceivePaymentEvent)
    return router;
}