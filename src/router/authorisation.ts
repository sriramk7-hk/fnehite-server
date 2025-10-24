import express from "express"
import { Login, REFRESH_ACCESS_TOKEN } from "../controller/authentication"
import { CatchAsync } from "../utils/error-handler"
import Validate from "../middleware/zod-validate"
import { LoginValidateSchema } from "../models/authorisationmanagement"
import { CreateUserValidateSchema } from "../models/users"
import { CreateUser } from "../controller/users"

const WITHOUT_TOEKN = (router: express.Router) => {
    router.post("/create/user", Validate(CreateUserValidateSchema), CatchAsync(CreateUser))
    router.post("/login", Validate(LoginValidateSchema), CatchAsync(Login))
    router.post("/refresh/token",  REFRESH_ACCESS_TOKEN)
}

export default { WITHOUT_TOEKN }