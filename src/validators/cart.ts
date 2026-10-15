import z from "zod";
import { CART_LIMITS } from "../constants/cart";
import { CART_ITEM_TYPE, CART_MODE } from "../enums/cart";
import { SIP_FREQUENCY } from "../enums/funds";

/**
 * Zod schemas for the cart checkout endpoints.
 * Types consumed by the controllers and logic layer are inferred from
 * these schemas via `z.infer<...>` so schema and types cannot drift.
 */

const cartItemTypeEnum = z.enum(Object.values(CART_ITEM_TYPE) as [
    typeof CART_ITEM_TYPE.FUND,
    typeof CART_ITEM_TYPE.BUNDLE
]);

const sipFrequencyEnum = z.enum(SIP_FREQUENCY);

const amountSchema = z.number().positive();

// -------------------- Lumpsum --------------------

const cartLumpsumFundItem = z.object({
    sourceItemId: z.string().optional(),
    type: z.literal(CART_ITEM_TYPE.FUND),
    isin: z.string().min(1),
    amount: amountSchema
});

const cartLumpsumBundleItem = z.object({
    sourceItemId: z.string().optional(),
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
    installmentDay: z.number().int().min(1).max(31).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    totalInstallments: z.number().int().positive()
} as const;

const cartSIPFundItem = z.object({
    sourceItemId: z.string().optional(),
    type: z.literal(CART_ITEM_TYPE.FUND),
    isin: z.string().min(1),
    ...sipCommonFields
});

const cartSIPBundleItem = z.object({
    sourceItemId: z.string().optional(),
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
CartLumpsumCheckoutSchema,CartPaymentSchema,CartSIPCheckoutSchema
};

// Cart mode is not part of the request body — it is inferred from the
// endpoint (`/cart/checkout/lumpsum` vs `/cart/checkout/sip`). The CART_MODE
// enum is exported here for downstream consumers that need the literal type.
export { CART_MODE };
