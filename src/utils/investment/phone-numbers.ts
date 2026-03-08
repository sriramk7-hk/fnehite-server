import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { z } from "zod";

const PhoneSchema = z.object({
  investorProfileId: z.string().min(1),
  phone_number: z.string().min(4),
  type: z.string().optional(),
  is_verified: z.boolean().optional(),
});

async function createPhoneNumber(payload: unknown) {
  const parsed = PhoneSchema.parse(payload);
  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_PHONE_NUMBER,
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating phone number");
}

async function updatePhoneNumber(id: string, payload: unknown) {
  if (!id) throw new Error("Missing phone number id");
  const parsed = PhoneSchema.partial().parse(payload);
  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_PHONE_NUMBER(id),
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating phone number");
}

export { createPhoneNumber, updatePhoneNumber };
