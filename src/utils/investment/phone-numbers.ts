import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";

async function createPhoneNumber(payload: any) {

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_PHONE_NUMBER,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating phone number");
}

async function updatePhoneNumber(id: string, payload: any) {
  if (!id) throw new Error("Missing phone number id");

  const res = await FintechPrimitivesServiceClient.patch(
    fintechPrimitives.ENDPOINTS.UPDATE_PHONE_NUMBER,
    { id, ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating phone number");
}

export { createPhoneNumber, updatePhoneNumber };
