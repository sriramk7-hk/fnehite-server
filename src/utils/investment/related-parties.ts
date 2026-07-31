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
        const res = await FintechPrimitivesServiceClient.patch(
            fintechPrimitives.ENDPOINTS.CREATE_PATCH_RELATED_PARTIES,
            { ...payload }
        );

        if (res && res.data) return res.data;
    } catch (err: any) {
        logger.error("Error updating related party:", err.response?.data || err.message || err);
        throw new Error("Failed to update related party");
    }
}

async function getRelatedPartyFP(id: string) {
    if (!id) throw new Error("Missing related party id");
    try {
        const res = await FintechPrimitivesServiceClient.get(
            fintechPrimitives.ENDPOINTS.GET_RELATED_PARTY_BY_ID(id)
        );
        if (res && res.data) return res.data;
    } catch (err: any) {
        logger.error("Error fetching related party:", err.response?.data || err.message || err);
        throw new Error("Failed to fetch related party");
    }
}

async function listRelatedPartiesFP(profileId?: string) {
    try {
        const res = await FintechPrimitivesServiceClient.get(
            fintechPrimitives.ENDPOINTS.LIST_RELATED_PARTIES,
            profileId ? { params: { profile: profileId } } : undefined
        );
        if (res && res.data) return res.data;
    } catch (err: any) {
        logger.error("Error listing related parties:", err.response?.data || err.message || err);
        throw new Error("Failed to list related parties");
    }
}

export { createRelatedParties, updateRelatedParties, getRelatedPartyFP, listRelatedPartiesFP };
