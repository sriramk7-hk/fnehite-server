import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";

async function createBankAccount(payload: any) {

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_BANK_ACCOUNT,
    {...payload}
  );

  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating bank account");
}

async function updateBankAccount(id: string, payload: any) {
  if (!id) throw new Error("Missing bank account id");

  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_BANK_ACCOUNT(id),
    {...payload}
  );

  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating bank account");
}

export { createBankAccount, updateBankAccount };
