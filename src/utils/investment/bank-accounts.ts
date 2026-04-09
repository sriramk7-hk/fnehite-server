import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { logger } from "../logger"

async function createBankAccount(payload: any) {

  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintechPrimitives.ENDPOINTS.CREATE_BANK_ACCOUNT,
      { ...payload }
    );

    if (res && res.data) return res.data;
  } catch (err: any) {
    logger.error("Error creating bank account:", err.response?.data || err.message || err);
    throw new Error("Failed to create bank account");
  }
}

async function updateBankAccount(id: string, payload: any) {

  try {
    if (!id) throw new Error("Missing bank account id");

    const res = await FintechPrimitivesServiceClient.patch(
      fintechPrimitives.ENDPOINTS.UPDATE_BANK_ACCOUNT,
      { id, ...payload }
    );

    if (res && res.data) return res.data;
  } catch (err: any) {
    logger.error("Error updating bank account:", err.response?.data || err.message || err);
    throw new Error("Failed to update bank account");
  }
}

export { createBankAccount, updateBankAccount };
