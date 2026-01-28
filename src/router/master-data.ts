import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { GetCountries } from "../controller/master-data"
import { cacheMiddleware } from "../middleware/redis"
import constants from "../constants"

const WITHOUT_TOKEN = (router: express.Router) => {
    router.get("/fetch/countries", cacheMiddleware(constants.REDIS_TIME_DURATIONS.THIRTY_DAYS), CatchAsync(GetCountries))
}

export default { WITHOUT_TOKEN }