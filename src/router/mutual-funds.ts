import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { GetIndividualMutualFunds, GetBundleMutualFunds } from "../controller/mutualfunds"
import { CreateLumpsumPurchase, CompleteOrder, RetryPurchase, BuySIP } from "../controller/mfPurchase"
import { CreateRedemption, CompleteRedemption } from "../controller/mfRedemption"
import { cacheMiddleware } from "../middleware/redis"
import constants from "../constants"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/fetch/individual/funds", CatchAsync(GetIndividualMutualFunds))
    router.get("/fetch/bundled/funds", CatchAsync(GetBundleMutualFunds))
    router.post("/purchase/lumpsum", CatchAsync(CreateLumpsumPurchase))
    router.post("/purchase/complete", CatchAsync(CompleteOrder))
    router.post("/purchase/retry", CatchAsync(RetryPurchase))
    router.post("/purchase/sip", CatchAsync(BuySIP))
    router.post("/redemption/create", CatchAsync(CreateRedemption))
    router.post("/redemption/complete", CatchAsync(CompleteRedemption))
}

export default { WITH_TOKEN }