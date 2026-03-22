import express from "express";
import { MandateSuccess } from "./mandate";

export const InitializePostbacks = (): express.Router => {
    const router = express.Router()
    router.post("/mandate/success", MandateSuccess)
    return router;
}