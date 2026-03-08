import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { z } from "zod";

const BankAccountSchema = z.object({
  investorProfileId: z.string().min(1),
  primaryAccountHolderName: z.string().min(1),
  accountNumber: z.string().min(1),
  typeOfAccount: z.string().min(1),
  ifscCode: z.string().min(4),
  bankName: z.string().optional(),
  branchName: z.string().optional(),
  branchAddress: z.string().optional(),
  branchContactNumber: z.string().optional(),
  branchCity: z.string().optional(),
  branchState: z.string().optional(),
  branchDistrict: z.string().optional(),
  cancelledCheque: z.string().optional(),
  isVerified: z.boolean().optional(),
});

type BankAccount = z.infer<typeof BankAccountSchema>;

async function createBankAccount(payload: unknown) {
  const parsed = BankAccountSchema.parse(payload);

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_BANK_ACCOUNT,
    parsed
  );

  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating bank account");
}

async function updateBankAccount(id: string, payload: unknown) {
  if (!id) throw new Error("Missing bank account id");

  const parsed = BankAccountSchema.partial().parse(payload);

  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_BANK_ACCOUNT(id),
    parsed
  );

  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating bank account");
}

export { createBankAccount, updateBankAccount };
