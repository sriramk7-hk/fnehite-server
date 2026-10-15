import express from "express";
import constants from "../constants";
import { AcceptCheckoutReview } from '../controller/checkout-review';
import {
CompleteLumpsumOrder, CreateBatchLumpsumOrder, CreateLumpsumPurchase, CreatePayment, GetOrderReviewStatus, GetOrderStatus, OrderConsentUpdation, RetryLumpsumPurchase
} from "../controller/mfPurchase";
import { CancelSIP, CreateBatchSIP, CreateSIP, GetSIPForInvestors, PurchasePlanConsentUpdation } from "../controller/mfPurchasePlan";
import { CompleteRedemption, CreateRedemption } from "../controller/mfRedemption";
import { GetBundleMutualFunds, GetIndividualMutualFunds, GetPaginatedIndividualMutualFunds } from "../controller/mutualfunds";
import { GetLinkableOrdersForInvestor, GetPendingOrdersInvestor } from "../controller/ordermaster";
import { FetchAndSyncFundSchemeCategoryWiseAumSummary, FetchAndSyncInvestmentAccountReturns, FetchAndSyncSchemeWiseReturns } from "../controller/reports";
import {
AttachOrderToConsent, GetTransactionConsentStatus, InitiateTransactionConsent, VerifyTransactionConsent, } from "../controller/transactionConsent";
import { CheckInvestorReadiness } from "../middleware/folio-defaults";
import { PaymentAccess } from '../middleware/payment-access';
import { PaymentIdempotency } from '../middleware/payment-idempotency';
import { cacheMiddleware } from "../middleware/redis";
import { CatchAsync } from "../utils/error-handler";

const WITH_TOKEN = (router: express.Router) => {
    router.get("/fetch/individual/funds", CatchAsync(GetIndividualMutualFunds))
    router.get("/fetch/individual/funds/list", CatchAsync(GetPaginatedIndividualMutualFunds))
    router.get("/fetch/bundled/funds", CatchAsync(GetBundleMutualFunds))
    router.get("/fetch/sips/:investorId", PaymentAccess, CatchAsync(GetSIPForInvestors))
    router.get("/fetch/pending/orders/:investorId", PaymentAccess, CatchAsync(GetPendingOrdersInvestor))
    router.get("/purchase/review/:orderId", PaymentAccess, CatchAsync(GetOrderReviewStatus))
    router.get("/fetch/order/status/:orderId", PaymentAccess, CatchAsync(GetOrderStatus))
    router.get("/fetch/orders/linkable/:investorId", CatchAsync(GetLinkableOrdersForInvestor))

    router.post('/purchase/reconcile', PaymentAccess, CatchAsync(GetOrderStatus));
    router.get('/purchase/attempt/:attemptId', PaymentAccess, CatchAsync(GetOrderStatus));

    router.post('/purchase/accept-selection', PaymentAccess, CatchAsync(AcceptCheckoutReview));

    // Reports
    router.get("/reports/investment-returns/:investorId", cacheMiddleware(constants.REDIS_TIME_DURATIONS.ONE_DAY), CatchAsync(FetchAndSyncInvestmentAccountReturns))
    router.get("/reports/scheme-returns/:investorId", CatchAsync(FetchAndSyncSchemeWiseReturns))
    router.get("/reports/fund-scheme-aum", CatchAsync(FetchAndSyncFundSchemeCategoryWiseAumSummary))

    router.post("/purchase/lumpsum", PaymentAccess, CheckInvestorReadiness, PaymentIdempotency, CatchAsync(CreateLumpsumPurchase))
    router.post("/batch/purchase/lumpsum", PaymentAccess, CheckInvestorReadiness, PaymentIdempotency, CatchAsync(CreateBatchLumpsumOrder))
    router.post("/purchase/complete", PaymentAccess, CatchAsync(CompleteLumpsumOrder))
    router.post("/purchase/retry", PaymentAccess, PaymentIdempotency, CatchAsync(RetryLumpsumPurchase))
    router.post("/purchase/sip", PaymentAccess, CheckInvestorReadiness, PaymentIdempotency, CatchAsync(CreateSIP))
    router.post("/batch/purchase/sip", PaymentAccess, CheckInvestorReadiness, PaymentIdempotency, CatchAsync(CreateBatchSIP))
    router.post("/sip/cancel/:orderId", PaymentAccess, CatchAsync(CancelSIP))
    router.post("/redemption/create", CheckInvestorReadiness, CatchAsync(CreateRedemption))
    router.post("/redemption/complete", CatchAsync(CompleteRedemption))
    router.post("/purchase/payment", PaymentAccess, PaymentIdempotency, CatchAsync(CreatePayment))

    router.patch("/purchase/consent", PaymentAccess, CatchAsync(OrderConsentUpdation))
    router.patch("/sip/consent", PaymentAccess, CatchAsync(PurchasePlanConsentUpdation))

    // Transaction-level OTP consent (modular; reused by purchase/redemption/SIP)
    router.post("/consent/init", CatchAsync(InitiateTransactionConsent))
    router.post("/consent/verify", CatchAsync(VerifyTransactionConsent))
    router.post("/consent/attach-order", CatchAsync(AttachOrderToConsent))
    router.get("/consent/:consentId/status", CatchAsync(GetTransactionConsentStatus))
}

export default { WITH_TOKEN }