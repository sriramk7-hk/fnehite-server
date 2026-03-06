import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { GetIndividualMutualFunds, GetBundleMutualFunds } from "../controller/mutualfunds"
import { cacheMiddleware } from "../middleware/redis"
import constants from "../constants"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/fetch/individual/funds", CatchAsync(GetIndividualMutualFunds))
}

export default { WITH_TOKEN }