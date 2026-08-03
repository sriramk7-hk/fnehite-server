import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { GetIndividualMutualFunds, GetPaginatedIndividualMutualFunds, GetBundleMutualFunds } from "../controller/mutualfunds"
import {
    CreatePayment, GetOrderReviewStatus, OrderConsentUpdation,
    CreateLumpsumPurchase, CompleteLumpsumOrder, RetryLumpsumPurchase, GetOrderStatus, CreateBatchLumpsumOrder
} from "../controller/mfPurchase"
import { CreateSIP, GetSIPForInvestors, CreateBatchSIP, PurchasePlanConsentUpdation, CancelSIP } from "../controller/mfPurchasePlan"
import { CreateRedemption, CompleteRedemption } from "../controller/mfRedemption"
import {
    InitiateTransactionConsent,
    VerifyTransactionConsent,
    GetTransactionConsentStatus,
    AttachOrderToConsent,
} from "../controller/transactionConsent"
import { cacheMiddleware } from "../middleware/redis"
import constants from "../constants"
import { CheckInvestorReadiness } from "../middleware/folio-defaults"
import { GetPendingOrdersInvestor, GetLinkableOrdersForInvestor } from "../controller/ordermaster"
import { FetchAndSyncInvestmentAccountReturns, FetchAndSyncSchemeWiseReturns, FetchAndSyncFundSchemeCategoryWiseAumSummary } from "../controller/reports"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/fetch/individual/funds", CatchAsync(GetIndividualMutualFunds))
    router.get("/fetch/individual/funds/list", CatchAsync(GetPaginatedIndividualMutualFunds))
    router.get("/fetch/bundled/funds", CatchAsync(GetBundleMutualFunds))
    router.get("/fetch/sips/:investorId", CatchAsync(GetSIPForInvestors))
    router.get("/fetch/pending/orders/:investorId", CatchAsync(GetPendingOrdersInvestor))
    router.get("/purchase/review/:orderId", CatchAsync(GetOrderReviewStatus))
    router.get("/fetch/order/status/:orderId", CatchAsync(GetOrderStatus))
    router.get("/fetch/orders/linkable/:investorId", CatchAsync(GetLinkableOrdersForInvestor))

    // Reports
    router.get("/reports/investment-returns/:investorId", cacheMiddleware(constants.REDIS_TIME_DURATIONS.ONE_DAY), CatchAsync(FetchAndSyncInvestmentAccountReturns))
    router.get("/reports/scheme-returns/:investorId", CatchAsync(FetchAndSyncSchemeWiseReturns))
    router.get("/reports/fund-scheme-aum", CatchAsync(FetchAndSyncFundSchemeCategoryWiseAumSummary))

    router.post("/purchase/lumpsum", CheckInvestorReadiness, CatchAsync(CreateLumpsumPurchase))
    router.post("/batch/purchase/lumpsum", CheckInvestorReadiness, CatchAsync(CreateBatchLumpsumOrder))
    router.post("/purchase/complete", CatchAsync(CompleteLumpsumOrder))
    router.post("/purchase/retry", CatchAsync(RetryLumpsumPurchase))
    router.post("/purchase/sip", CheckInvestorReadiness, CatchAsync(CreateSIP))
    router.post("/batch/purchase/sip", CheckInvestorReadiness, CatchAsync(CreateBatchSIP))
    router.post("/sip/cancel/:orderId", CatchAsync(CancelSIP))
    router.post("/redemption/create", CheckInvestorReadiness, CatchAsync(CreateRedemption))
    router.post("/redemption/complete", CatchAsync(CompleteRedemption))
    router.post("/purchase/payment", CatchAsync(CreatePayment))

    router.patch("/purchase/consent", CatchAsync(OrderConsentUpdation))
    router.patch("/sip/consent", CatchAsync(PurchasePlanConsentUpdation))

    // Transaction-level OTP consent (modular; reused by purchase/redemption/SIP)
    router.post("/consent/init", CatchAsync(InitiateTransactionConsent))
    router.post("/consent/verify", CatchAsync(VerifyTransactionConsent))
    router.post("/consent/attach-order", CatchAsync(AttachOrderToConsent))
    router.get("/consent/:consentId/status", CatchAsync(GetTransactionConsentStatus))
}

export default { WITH_TOKEN }