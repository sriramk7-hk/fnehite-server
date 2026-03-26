import { logger } from "../logger";
import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";

async function createPaymentMaster(payload: any) {
    try {
        const resp = await FintechPrimitivesServiceClient.post(fintechPrimitives.ENDPOINTS.CREATE_PAYMENT, payload);
        logger.info('Fintech Primitives payment creation response', resp.data);
        return resp.data;
    } catch (error: any) {        
        logger.error("Error creating payment:", error.response?.data || error.message || error);
        throw new Error("Failed to create payment");
    }
}
export { createPaymentMaster }