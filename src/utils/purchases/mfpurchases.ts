import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { logger } from "../logger";

async function createMFOrder(payload: any) {
	try {
		logger.info('Calling Fintech Primitives create MF order', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_ORDER as string, payload);
		logger.info('Fintech Primitives MF create response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error creating bank account:", error.response?.data || error.message || error);
        throw new Error("Failed to create bank account");
	}
}

async function updateMFOrder(payload: any) {
	try {
		logger.info('Calling Fintech Primitives update MF order', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
		const resp = await FintechPrimitivesServiceClient.patch(fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_ORDER as string, payload);
		logger.info('Fintech Primitives MF update response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error updating MF order:", error.response?.data || error.message || error);
        throw new Error("Failed to update MF order");
	}
}

async function createMFRedemption(payload: any) {
	try {
		logger.info('Calling Fintech Primitives create MF redemption', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER, payload });
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER as string, payload);
		logger.info('Fintech Primitives MF redemption response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error creating MF redemption:", error.response?.data || error.message || error);
		throw new Error("Failed to create MF redemption");
	}
}

async function updateMFRedemption(payload: any) {
	try {
		logger.info('Calling Fintech Primitives update MF redemption', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER, payload });
		const resp = await FintechPrimitivesServiceClient.patch(fintechPrimitives.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER as string, payload);
		logger.info('Fintech Primitives MF redemption update response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error updating MF redemption:", error.response?.data || error.message || error);
        throw new Error("Failed to update MF redemption");
	}
}

async function createPurchasePlanSIP(payload: any) {
	try {
		logger.info('Calling Fintech Primitives create Purchase Plan SIP', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload });
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP as string, payload);
		logger.info('Fintech Primitives Purchase Plan SIP response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error creating Purchase Plan SIP:", error.response?.data || error.message || error);
        throw new Error("Failed to create Purchase Plan SIP");
	}
}

export { createMFOrder, updateMFOrder, createMFRedemption, updateMFRedemption, createPurchasePlanSIP }