
import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { logger } from "../logger";

const CREATE_MANDATE_ENDPOINT = fintechPrimitives.ENDPOINTS.CREATE_MANDATE;
const GET_MANDATE_ENDPOINT = fintechPrimitives.ENDPOINTS.GET_MANDATE;
const GET_ALL_MANDATES_ENDPOINT = fintechPrimitives.ENDPOINTS.GET_ALL_MANDATES;
const CANCEL_MANDATE_ENDPOINT = fintechPrimitives.ENDPOINTS.CANCEL_MANDATE
const AUTHORIZE_MANDATE_ENDPOINT = fintechPrimitives.ENDPOINTS.AUTHORIZE_MANDATE

async function createMandateMaster(payload: any) {
	try {
		logger.info('Calling Fintech Primitives create mandate', { endpoint: CREATE_MANDATE_ENDPOINT, payload });
		const resp = await FintechPrimitivesServiceClient.post(CREATE_MANDATE_ENDPOINT, payload);
		logger.info('Fintech Primitives mandate create response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error creating mandate:", error.response?.data || error.message || error);
		throw new Error("Failed to create mandate");
	}
}

async function authorizeMandate(payload: any) {
    try {
        logger.info('Calling Fintech Primitives authorize mandate', { endpoint: AUTHORIZE_MANDATE_ENDPOINT, payload });
        const resp = await FintechPrimitivesServiceClient.post(AUTHORIZE_MANDATE_ENDPOINT, payload);
        logger.info('Fintech Primitives mandate authorize response', resp.data);
        return resp.data;
    } catch (error: any) {        
        logger.error("Error authorizing mandate:", error.response?.data || error.message || error);
        throw new Error("Failed to authorize mandate");
    }
}

async function getMandateById(id: string) {
	try {
		logger.info('Calling Fintech Primitives get mandate by id', { endpoint: GET_MANDATE_ENDPOINT(id) });
		const resp = await FintechPrimitivesServiceClient.get(GET_MANDATE_ENDPOINT(id));
		logger.info('Fintech Primitives mandate get response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error fetching mandate:", error.response?.data || error.message || error);
		throw new Error("Failed to fetch mandate");
	}
}

async function getAllMandates(params?: any) {
	try {
		logger.info('Calling Fintech Primitives get all mandates', { endpoint: GET_ALL_MANDATES_ENDPOINT, params });
		const resp = await FintechPrimitivesServiceClient.get(GET_ALL_MANDATES_ENDPOINT, { params });
		logger.info('Fintech Primitives mandates get all response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error fetching mandates:", error.response?.data || error.message || error);
		throw new Error("Failed to fetch mandates");
	}
}


async function cancelMandate(id: string) {
	try {
		logger.info('Calling Fintech Primitives cancel mandate', { endpoint: CANCEL_MANDATE_ENDPOINT(id) });
		const resp = await FintechPrimitivesServiceClient.post(CANCEL_MANDATE_ENDPOINT(id));
		logger.info('Fintech Primitives mandate cancel response', resp.data);
		return resp.data;
	} catch (error: any) {
		logger.error("Error cancelling mandate:", error.response?.data || error.message || error);
		throw new Error("Failed to cancel mandate");
	}
}

export function generateMandateDatesBasedOnYear(years: number = 15) {
	const now = new Date();
	const startDate = new Date(now);
	const endDate = new Date(now);
	endDate.setFullYear(endDate.getFullYear() + years);
	return {
		startDate: startDate.toISOString(),
		endDate: endDate.toISOString(),
	};
}

export { createMandateMaster, getMandateById, getAllMandates, cancelMandate, authorizeMandate }
