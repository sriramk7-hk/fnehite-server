import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { z } from "zod";

const AddressSchema = z.object({
  investorProfileId: z.string().min(1),
  address_line1: z.string().min(1),
  address_line2: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  pincode: z.string().optional(),
  address_type: z.string().optional(),
});

async function createAddress(payload: unknown) {
  const parsed = AddressSchema.parse(payload);
  const res = await FintechPrimitivesServiceClient.post(
    fintechPrimitives.ENDPOINTS.CREATE_ADDRESS,
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating address");
}

async function updateAddress(id: string, payload: unknown) {
  if (!id) throw new Error("Missing address id");
  const parsed = AddressSchema.partial().parse(payload);
  const res = await FintechPrimitivesServiceClient.put(
    fintechPrimitives.ENDPOINTS.UPDATE_ADDRESS(id),
    parsed
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when updating address");
}

export { createAddress, updateAddress };
