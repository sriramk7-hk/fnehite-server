import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { logger } from "../logger"

async function createRelatedParties(payload: any) {

    try {
        const res = await FintechPrimitivesServiceClient.post(
            fintechPrimitives.ENDPOINTS.CREATE_PATCH_RELATED_PARTIES,
            { ...payload }
        );

        if (res && res.data) return res.data;
    } catch (err: any) {
        logger.error("Error creating related party:", err.response?.data || err.message || err);
        throw new Error("Failed to create related party");
    }
}

async function updateRelatedParties(payload: any) {

    try {
        const res = await FintechPrimitivesServiceClient.put(
            fintechPrimitives.ENDPOINTS.CREATE_PATCH_RELATED_PARTIES,
            { ...payload }
        );

        if (res && res.data) return res.data;
    } catch (err: any) {
        logger.error("Error updating related party:", err.response?.data || err.message || err);
        throw new Error("Failed to update related party");
    }
}

export { createRelatedParties, updateRelatedParties };
