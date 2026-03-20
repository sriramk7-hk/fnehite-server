import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { GetCountries, GetIFSCInformation, GetStates } from "../controller/master-data"
import { cacheMiddleware } from "../middleware/redis"
import constants from "../constants"

const WITHOUT_TOKEN = (router: express.Router) => {
    router.get("/fetch/countries", cacheMiddleware(constants.REDIS_TIME_DURATIONS.THIRTY_DAYS), CatchAsync(GetCountries))
    router.get("/fetch/states", cacheMiddleware(constants.REDIS_TIME_DURATIONS.THIRTY_DAYS), CatchAsync(GetStates))
    router.get("/fetch/bank-info/byisfc/:ifsc", CatchAsync(GetIFSCInformation))
}

export default { WITHOUT_TOKEN }