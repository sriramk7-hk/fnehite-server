import z from "zod";
import { CART_ITEM_TYPE, CART_MODE } from "../enums/cart";
import { SIP_FREQUENCY } from "../enums/funds";
import { CART_LIMITS } from "../constants/cart";

/**
 * Zod schemas for the cart checkout endpoints.
 * Types consumed by the controllers and logic layer are inferred from
 * these schemas via `z.infer<...>` so schema and types cannot drift.
 */

const cartItemTypeEnum = z.enum(Object.values(CART_ITEM_TYPE) as [
    typeof CART_ITEM_TYPE.FUND,
    typeof CART_ITEM_TYPE.BUNDLE
]);

const sipFrequencyEnum = z.enum(Object.values(SIP_FREQUENCY) as [string, ...string[]]);

const amountSchema = z.number().positive();

// -------------------- Lumpsum --------------------

const cartLumpsumFundItem = z.object({
    type: z.literal(CART_ITEM_TYPE.FUND),
    isin: z.string().min(1),
    amount: amountSchema
});

const cartLumpsumBundleItem = z.object({
    type: z.literal(CART_ITEM_TYPE.BUNDLE),
    bundleId: z.string().min(1),
    amount: amountSchema
});

const cartLumpsumItem = z.discriminatedUnion("type", [
    cartLumpsumFundItem,
    cartLumpsumBundleItem
]);

const CartLumpsumCheckoutSchema = z.object({
    investorId: z.string().min(1),
    items: z.array(cartLumpsumItem)
        .min(CART_LIMITS.MIN_ITEMS)
        .max(CART_LIMITS.MAX_ITEMS)
});

// -------------------- SIP --------------------

const sipCommonFields = {
    amount: amountSchema,
    mandateId: z.string().min(1),
    frequency: sipFrequencyEnum,
    totalInstallments: z.number().int().positive()
} as const;

const cartSIPFundItem = z.object({
    type: z.literal(CART_ITEM_TYPE.FUND),
    isin: z.string().min(1),
    ...sipCommonFields
});

const cartSIPBundleItem = z.object({
    type: z.literal(CART_ITEM_TYPE.BUNDLE),
    bundleId: z.string().min(1),
    ...sipCommonFields
});

const cartSIPItem = z.discriminatedUnion("type", [
    cartSIPFundItem,
    cartSIPBundleItem
]);

const CartSIPCheckoutSchema = z.object({
    investorId: z.string().min(1),
    items: z.array(cartSIPItem)
        .min(CART_LIMITS.MIN_ITEMS)
        .max(CART_LIMITS.MAX_ITEMS)
});

// -------------------- Payment --------------------

const CartPaymentSchema = z.object({
    uniqueBundleOrderId: z.string().min(1),
    paymentMethod: z.string().min(1)
});

// -------------------- Inferred types --------------------

export type CartLumpsumItem = z.infer<typeof cartLumpsumItem>;
export type CartSIPItem = z.infer<typeof cartSIPItem>;
export type CartLumpsumCheckoutInput = z.infer<typeof CartLumpsumCheckoutSchema>;
export type CartSIPCheckoutInput = z.infer<typeof CartSIPCheckoutSchema>;
export type CartPaymentInput = z.infer<typeof CartPaymentSchema>;

export {
    CartLumpsumCheckoutSchema,
    CartSIPCheckoutSchema,
    CartPaymentSchema
}

// Cart mode is not part of the request body — it is inferred from the
// endpoint (`/cart/checkout/lumpsum` vs `/cart/checkout/sip`). The CART_MODE
// enum is exported here for downstream consumers that need the literal type.
export { CART_MODE }
