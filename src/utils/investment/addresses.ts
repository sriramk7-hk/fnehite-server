import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";

async function createAddress(payload: any) {

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_ADDRESS,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating address");
}

async function updateAddress(id: string, payload: any) {
  if (!id) throw new Error("Missing address id");

  const res = await FintechPrimitivesServiceClient.patch(
    fintechPrimitives.ENDPOINTS.UPDATE_ADDRESS,
    { id, ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating address");
}

export { createAddress, updateAddress };
