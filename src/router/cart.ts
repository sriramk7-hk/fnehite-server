import express from "express";
import { CatchAsync } from "../utils/error-handler";
import { CheckInvestorReadiness } from "../middleware/folio-defaults";
import { CheckoutCartLumpsum, CheckoutCartSIP } from "../controller/cart";
import { CART_ROUTES } from "../constants/cart";

/**
 * Registers the cart checkout routes. Post-checkout flows (payment,
 * status polling, order review, completion) intentionally reuse the
 * existing endpoints defined in `router/mutual-funds.ts` because the
 * cart flow persists orders under a `uniqueBundleOrderId` that those
 * endpoints already handle.
 */
const WITH_TOKEN = (router: express.Router) => {
    router.post(CART_ROUTES.CHECKOUT_LUMPSUM, CheckInvestorReadiness, CatchAsync(CheckoutCartLumpsum));
    router.post(CART_ROUTES.CHECKOUT_SIP, CheckInvestorReadiness, CatchAsync(CheckoutCartSIP));
};

export default { WITH_TOKEN };
