import express from "express";
import { CART_ROUTES } from "../constants/cart";
import { CheckoutCartLumpsum, CheckoutCartSIP } from "../controller/cart";
import { CheckInvestorReadiness } from "../middleware/folio-defaults";
import { PaymentAccess } from '../middleware/payment-access';
import { PaymentIdempotency } from '../middleware/payment-idempotency';
import { CatchAsync } from "../utils/error-handler";

/**
 * Registers the cart checkout routes. Post-checkout flows (payment,
 * status polling, order review, completion) intentionally reuse the
 * existing endpoints defined in `router/mutual-funds.ts` because the
 * cart flow persists orders under a `uniqueBundleOrderId` that those
 * endpoints already handle.
 */
const WITH_TOKEN = (router: express.Router) => {
    router.post(CART_ROUTES.CHECKOUT_LUMPSUM, PaymentAccess, CheckInvestorReadiness, PaymentIdempotency, CatchAsync(CheckoutCartLumpsum));
    router.post(CART_ROUTES.CHECKOUT_SIP, PaymentAccess, CheckInvestorReadiness, PaymentIdempotency, CatchAsync(CheckoutCartSIP));
};

export default { WITH_TOKEN };
