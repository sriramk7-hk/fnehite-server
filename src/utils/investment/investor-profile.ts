import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { GENDER } from "../../enums/investormasters";


async function createInvestorProfile(payload: any) {

  try {

    console.log(payload)
    const res = await FintechPrimitivesServiceClient.post(
      fintechPrimitives.ENDPOINTS.CREATE_INVESTOR_PROFILE,
      { ...payload }
    );

    console.log("Response from creating investor profile:", res?.data);

    if (res && res.data) {
      return res.data;
    }
  } catch (error: any) {
    console.error("Error creating investor profile:", error.response?.data || error.message || error, error.response?.data?.error?.errors);
    throw new Error("Failed to create investor profile");
  }

}

async function updateInvestorProfile(id: string, payload: any) {


  try {
    if (!id) throw new Error("Missing investor profile id");

    const res = await FintechPrimitivesServiceClient.patch(
      fintechPrimitives.ENDPOINTS.UPDATE_INVESTOR_PROFILE,
      { id, ...payload }
    );

    if (res && res.data) {
      return res.data;
    }
  } catch (error: any) {
    console.error("Error updating investor profile:", error.response?.data || error.message || error);
    throw new Error("Failed to updating investor profile");
  }
}

export { createInvestorProfile, updateInvestorProfile };

