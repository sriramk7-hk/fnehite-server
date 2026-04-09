import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";

async function createEmailAddress(payload: any) {

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_EMAIL_ADDRESS,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating email address");
}

async function updateEmailAddress(id: string, payload: any) {
  if (!id) throw new Error("Missing email address id");

  const res = await FintechPrimitivesServiceClient.patch(
    fintechPrimitives.ENDPOINTS.UPDATE_EMAIL_ADDRESS,
    { id, ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating email address");
}

export { createEmailAddress, updateEmailAddress };
