import express from "express";
import { HandleWebhookEventMandate } from "./mandate";

export const InitializeWebhooks = (): express.Router => {
    const router = express.Router()
    router.post("/mandate", HandleWebhookEventMandate)
    return router;
}