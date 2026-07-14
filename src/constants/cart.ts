import { BUNDLE_ORDER_ID_PREFIX } from "./funds";

/**
 * Constants for the cart-based batch purchase flow.
 * All literal strings the cart flow uses live here so a rename is one edit.
 */

const CART_ORDER_ID_PREFIX = "CART-ORD-"

const CART_ROUTES = {
    CHECKOUT_LUMPSUM: "/cart/checkout/lumpsum",
    CHECKOUT_SIP: "/cart/checkout/sip",
    CHECKOUT_PAYMENT: "/cart/checkout/payment",
    GET_ORDER_REVIEW: "/cart/order/review/:orderId",
    GET_ORDER_STATUS: "/cart/order/status/:orderId",
    COMPLETE_ORDER: "/cart/order/complete"
} as const;

const CART_LIMITS = {
    MIN_ITEMS: 1,
    MAX_ITEMS: 20
} as const;

const CART_ERROR_MESSAGES = {
    EMPTY_CART: "Cart is empty",
    TOO_MANY_ITEMS: `Cart cannot have more than ${CART_LIMITS.MAX_ITEMS} items`,
    MISSING_INVESTOR: "Missing investorId",
    MISSING_ITEMS: "Missing items array",
    INVESTOR_NOT_FOUND: "Investor profile not found",
    INVESTMENT_ACCOUNT_MISSING: "Investment account required for this investor",
    FUND_NOT_FOUND: "One or more funds could not be resolved from the provided ISINs",
    BUNDLE_NOT_FOUND: "One or more bundles could not be resolved from the provided bundleIds",
    MANDATE_NOT_FOUND: "One or more mandates could not be resolved for the SIP items",
    FP_BATCH_FAILED: "Batch order creation failed at the third-party provider",
    ORDER_NOT_FOUND: "Cart order not found",
    PAYMENT_ALREADY_COMPLETED: "Payment already completed for this cart order",
    PAYMENT_INITIATION_FAILED: "Payment initiation failed"
} as const;

/**
 * Detects whether a string order ID belongs to any batched flow
 * (currently bundle-created or cart-created). Consumers should use this
 * helper instead of hard-coding a single prefix check.
 */
const isBatchedOrderId = (id: string): boolean =>
    typeof id === "string" &&
    (id.startsWith(BUNDLE_ORDER_ID_PREFIX) || id.startsWith(CART_ORDER_ID_PREFIX));

const isCartOrderId = (id: string): boolean =>
    typeof id === "string" && id.startsWith(CART_ORDER_ID_PREFIX);

export {
    CART_ORDER_ID_PREFIX,
    CART_ROUTES,
    CART_LIMITS,
    CART_ERROR_MESSAGES,
    isBatchedOrderId,
    isCartOrderId
}
