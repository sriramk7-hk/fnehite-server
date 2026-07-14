/**
 * Cart-specific enums for the cart-based batch purchase flow.
 * Kept isolated from `enums/transaction.ts` so the existing single-order
 * and bundle flows are not affected. Follows the `as const` + derived
 * string-literal type pattern from `enums/status.ts` for full type safety.
 */

const CART_MODE = {
    LUMPSUM: 'LUMPSUM',
    SIP: 'SIP'
} as const;

const CART_ITEM_TYPE = {
    FUND: 'FUND',
    BUNDLE: 'BUNDLE'
} as const;

export type CartModeType = typeof CART_MODE[keyof typeof CART_MODE];
export type CartItemTypeType = typeof CART_ITEM_TYPE[keyof typeof CART_ITEM_TYPE];

export { CART_MODE, CART_ITEM_TYPE }
