import express from "express"
import { CreateEmail, DeleteEmail, SetPrimaryEmail } from "../controller/email-master"
import { CreatePhone, DeletePhone, SetPrimaryPhone } from "../controller/phone-master"
import { CatchAsync } from "../utils/error-handler"

const WITH_TOKEN = (router: express.Router) => {
    // Email routes
    router.post("/create/email", CatchAsync(CreateEmail))
    router.patch("/update/email/primary/:emailId", CatchAsync(SetPrimaryEmail))
    router.delete("/delete/email/:emailId", CatchAsync(DeleteEmail))

    // Phone routes
    router.post("/create/phone", CatchAsync(CreatePhone))
    router.patch("/update/phone/primary/:phoneId", CatchAsync(SetPrimaryPhone))
    router.delete("/delete/phone/:phoneId", CatchAsync(DeletePhone))
}

export default { WITH_TOKEN }
