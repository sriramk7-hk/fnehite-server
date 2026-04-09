import express from "express"
import { CreateAddressValidateSchema } from "../models/investormasters/addressmaster"
import { CreateAddress, DeleteAddress } from "../controller/addressesmaster"
import { CatchAsync } from "../utils/error-handler"
import Validate from "../middleware/zod-validate"

const WITH_TOKEN = (router: express.Router) => {
    router.post("/create/address", Validate(CreateAddressValidateSchema), CatchAsync(CreateAddress))
    router.delete("/delete/address/:addressId", CatchAsync(DeleteAddress))
}

export default { WITH_TOKEN }