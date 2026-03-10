import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";

async function createDematAccount(payload: any) {

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_DEMAT_ACCOUNT,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating demat account");
}

async function updateDematAccount(id: string, payload: any) {
  if (!id) throw new Error("Missing demat account id");
  
  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_DEMAT_ACCOUNT(id),
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating demat account");
}

export { createDematAccount, updateDematAccount };
