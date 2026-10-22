import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { logger } from "../logger";
import { customAlphabet } from 'nanoid';
import { BUNDLE_ORDER_ID_PREFIX } from "../../constants/funds";
import { toPurchaseError } from './purchase-error';

function generateUniqueBundleOrderId() {
	const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
	const nanoid = customAlphabet(alphabet, 12);

	const id = nanoid();

	const parts = id.match(/.{1,4}/g);
	return `${BUNDLE_ORDER_ID_PREFIX}${parts?.join('-')}`;
}

async function createMFOrder(payload: any) {
	try {
		logger.info('Calling Fintech Primitives create MF order', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_ORDER as string, payload);
		logger.info('Fintech Primitives MF create response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error creating MF Order:", error.response?.data || error.message || error);
		throw toPurchaseError(error, "Failed to create MF order");
	}
}

async function retryMFPurchase(mfPurchaseReferenceId: string) {
	try {
		const endpoint = fintechPrimitives.ENDPOINTS.RETRY_MF_PURCHASE(mfPurchaseReferenceId);
		logger.info('Calling Fintech Primitives retry MF purchase', { endpoint });
		const resp = await FintechPrimitivesServiceClient.post(endpoint as string);
		logger.info('Fintech Primitives MF retry response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error retrying MF Order:", error.response?.data || error.message || error);
		throw new Error("Failed to retry MF Order");
	}
}

async function createBatchMFOrder(payload: any) {
	try {
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_PATCH_BATCH_MF_ORDER as string, payload);
		logger.info('Fintech Primitives MF batch create response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error creating batch MF Order:", error.response?.data || error.message || error);
		throw toPurchaseError(error, "Failed to create MF batch order");
	}
}

async function getMFOrder(orderId: any) {
	logger.info('Fintech Primitives MF get PARAMS', orderId);

	try {
		const resp = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_MF_ORDER(orderId) as string);
		logger.info('Fintech Primitives MF get response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error fetching MF Order:", error.response?.data || error.message || error);
		throw new Error("Failed to MF Order");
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

async function updateBatchMFOrder(payload: any) {
	try {
		logger.info('Calling Fintech Primitives update batch MF order', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_BATCH_MF_ORDER, payload });
		const resp = await FintechPrimitivesServiceClient.patch(fintechPrimitives.ENDPOINTS.CREATE_PATCH_BATCH_MF_ORDER as string, payload);
		logger.info('Fintech Primitives MF batch update response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error updating MF batch order:", error.response?.data || error.message || error);
		throw new Error("Failed to update MF batch order");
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
		throw toPurchaseError(error, "Failed to create SIP purchase plan");
	}
}

async function createBatchPurchasePlanSIP(payload: any) {
	try {
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_BATCH_PATCH_PURCHASE_PLAN_SIP as string, payload);
		logger.info('Fintech Primitives Purchase Plan SIP response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error creating Purchase Plan SIP:", error.response?.data || error.message || error);
		throw toPurchaseError(error, "Failed to create SIP purchase plans");
	}
}

async function updatePurchasePlanSIP(payload: any) {
	try {
		logger.info('Calling Fintech Primitives update Purchase Plan SIP', { endpoint: fintechPrimitives.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload });
		const resp = await FintechPrimitivesServiceClient.patch(fintechPrimitives.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP as string, payload);
		logger.info('Fintech Primitives Purchase Plan SIP response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error updating Purchase Plan SIP:", error.response?.data || error.message || error);
		throw new Error("Failed to update Purchase Plan SIP");
	}
}

async function cancelPurchasePlanSIP(payload: { id: string; cancellation_code: string; cancellation_reason?: string }) {
	try {
		logger.info('Calling Fintech Primitives cancel Purchase Plan SIP', { endpoint: fintechPrimitives.ENDPOINTS.CANCEL_PURCHASE_PLAN_SIP, payload });
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CANCEL_PURCHASE_PLAN_SIP as string, payload);
		logger.info('Fintech Primitives Purchase Plan SIP cancel response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error cancelling Purchase Plan SIP:", error.response?.data || error.message || error);
		throw new Error("Failed to cancel Purchase Plan SIP");
	}
}

async function generateSIPInstallment(payload: any) {
	try {
		logger.info('Calling Fintech Primitives Generate Installment SIP', { endpoint: fintechPrimitives.ENDPOINTS.GENERATE_SIP_INSTALLMENT, payload });
		const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.GENERATE_SIP_INSTALLMENT as string, payload);
		logger.info('Fintech Primitives Generate Installment SIP response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error updating Purchase Plan SIP:", error.response?.data || error.message || error);
		throw new Error("Failed to Generate Installment SIP");
	}
}

export { createMFOrder, getMFOrder, createBatchMFOrder, updateBatchMFOrder, generateUniqueBundleOrderId, updatePurchasePlanSIP, cancelPurchasePlanSIP, updateMFOrder, createBatchPurchasePlanSIP, createMFRedemption, updateMFRedemption, createPurchasePlanSIP, generateSIPInstallment, retryMFPurchase }
