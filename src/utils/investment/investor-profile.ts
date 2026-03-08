import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { z } from "zod";
import { GENDER } from "../../enums/investormasters";

const InvestorProfileSchema = z.object({
  investor_name: z.string().min(1),
  investor_type: z.string().optional(),
  pan: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().min(6).optional(),
  dob: z.string().optional(), 
  gender: z.enum([GENDER.MALE, GENDER.FEMALE]).optional(),
  address: z.any().optional(),
  bank_account: z.any().optional(),
});

type InvestorProfile = z.infer<typeof InvestorProfileSchema>;

async function createInvestorProfile(payload: unknown) {
  const parsed = InvestorProfileSchema.parse(payload);

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_INVESTOR_PROFILE,
    parsed
  );

  if (res && res.data) {
    return res.data;
  }

  throw new Error("Unexpected response from fintech primitives when creating investor profile");
}

async function updateInvestorProfile(id: string, payload: unknown) {
  if (!id) throw new Error("Missing investor profile id");

  const parsed = InvestorProfileSchema.partial().parse(payload);

  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_INVESTOR_PROFILE(id),
    parsed
  );

  if (res && res.data) {
    return res.data;
  }

  throw new Error("Unexpected response from fintech primitives when updating investor profile");
}

export { createInvestorProfile, updateInvestorProfile };

