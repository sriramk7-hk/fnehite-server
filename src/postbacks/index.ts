import express from "express";
import { MandateSuccess } from "./mandate";
import { PurchaseSuccess } from "./purchase";

export const InitializePostbacks = (): express.Router => {
    const router = express.Router()
    router.post("/mandate/success", MandateSuccess)
    router.post("/purchase/success", PurchaseSuccess)
    return router;
}