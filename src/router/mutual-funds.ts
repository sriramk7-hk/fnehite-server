import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { GetIndividualMutualFunds, GetBundleMutualFunds } from "../controller/mutualfunds"
import { CreateLumpsumPurchase, CompleteLumpsumOrder, RetryLumpsumPurchase, CreateSIP, GetSIPForInvestors } from "../controller/mfPurchase"
import { CreateRedemption, CompleteRedemption } from "../controller/mfRedemption"
import { cacheMiddleware } from "../middleware/redis"
import constants from "../constants"
import { CheckInvestorReadiness } from "../middleware/folio-defaults"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/fetch/individual/funds", CatchAsync(GetIndividualMutualFunds))
    router.get("/fetch/bundled/funds", CatchAsync(GetBundleMutualFunds))
    router.get("/fetch/sips/:investorId", CatchAsync(GetSIPForInvestors))

    router.post("/purchase/lumpsum", CheckInvestorReadiness, CatchAsync(CreateLumpsumPurchase))
    router.post("/purchase/complete", CatchAsync(CompleteLumpsumOrder))
    router.post("/purchase/retry", CatchAsync(RetryLumpsumPurchase))
    router.post("/purchase/sip", CheckInvestorReadiness, CatchAsync(CreateSIP))
    router.post("/redemption/create", CheckInvestorReadiness, CatchAsync(CreateRedemption))
    router.post("/redemption/complete", CatchAsync(CompleteRedemption))
}

export default { WITH_TOKEN }