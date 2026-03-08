import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { z } from "zod";

const MfInvestmentSchema = z.object({
  investorProfileId: z.string().min(1),
  account_number: z.string().min(1),
  folio_number: z.string().optional(),
  distributor_code: z.string().optional(),
  is_verified: z.boolean().optional(),
});

async function createMfInvestmentAccount(payload: unknown) {
  const parsed = MfInvestmentSchema.parse(payload);
  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_MF_INVESTMENT_ACCOUNT,
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating MF investment account");
}

async function updateMfInvestmentAccount(id: string, payload: unknown) {
  if (!id) throw new Error("Missing MF investment account id");
  const parsed = MfInvestmentSchema.partial().parse(payload);
  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_MF_INVESTMENT_ACCOUNT(id),
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating MF investment account");
}

export { createMfInvestmentAccount, updateMfInvestmentAccount };
