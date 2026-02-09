import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { PreVerification } from "../controller/preverification"

const WITH_TOKEN = (router: express.Router) => {
    router.post("/pre-verification", CatchAsync(PreVerification))
}

export default { WITH_TOKEN }