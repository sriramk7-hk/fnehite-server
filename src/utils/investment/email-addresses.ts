import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { z } from "zod";

const EmailSchema = z.object({
  investorProfileId: z.string().min(1),
  email: z.string().email(),
  type: z.string().optional(),
  is_verified: z.boolean().optional(),
});

async function createEmailAddress(payload: unknown) {
  const parsed = EmailSchema.parse(payload);
  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_EMAIL_ADDRESS,
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating email address");
}

async function updateEmailAddress(id: string, payload: unknown) {
  if (!id) throw new Error("Missing email address id");
  const parsed = EmailSchema.partial().parse(payload);
  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_EMAIL_ADDRESS(id),
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating email address");
}

export { createEmailAddress, updateEmailAddress };
