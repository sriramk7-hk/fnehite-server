import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";

async function getMfInvestmentAccountById(mfInvestmentId: string) {
  if (!mfInvestmentId) throw new Error("Missing MF investment account id");
  const res = await FintechPrimitivesServiceClient.get(
    fintechPrimitives.ENDPOINTS.GET_MF_INVESTMENT_ACCOUNT_BY_ID(mfInvestmentId)
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when fetching MF investment account by id");
}

async function createMfInvestmentAccount(payload: any) {

  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_INVESTMENT_ACCOUNT,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating MF investment account");
}

async function updateMfInvestmentAccount(id: string, payload: any) {
  if (!id) throw new Error("Missing MF investment account id");
  try {
    const res = await FintechPrimitivesServiceClient.patch(
      fintechPrimitives.ENDPOINTS.CREATE_PATCH_MF_INVESTMENT_ACCOUNT,
      { id, ...payload }
    );
    if (res && res.data) return res.data;
  } catch (err: any) {
    console.error("Error in updateMfInvestmentAccount:", err?.response?.data?.errors);
    throw new Error("Unexpected response from fintech primitives when updating MF investment account");
  }
}

export { createMfInvestmentAccount, updateMfInvestmentAccount, getMfInvestmentAccountById };
