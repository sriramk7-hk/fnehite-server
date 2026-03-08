import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { z } from "zod";

const DematSchema = z.object({
  investorProfileId: z.string().min(1),
  dp_id: z.string().min(1),
  beneficiary_account: z.string().min(1),
  depository: z.string().optional(),
  is_verified: z.boolean().optional(),
});

async function createDematAccount(payload: unknown) {
  const parsed = DematSchema.parse(payload);
  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_DEMAT_ACCOUNT,
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating demat account");
}

async function updateDematAccount(id: string, payload: unknown) {
  if (!id) throw new Error("Missing demat account id");
  const parsed = DematSchema.partial().parse(payload);
  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_DEMAT_ACCOUNT(id),
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating demat account");
}

export { createDematAccount, updateDematAccount };
