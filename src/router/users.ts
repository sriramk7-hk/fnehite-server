import express from "express"
import { GetAllUsers, GetUserInfoById, GetUserInfoByToken } from "../controller/users"
import { CreateMember, GetMemberById, GetMembersByParentId, GetMembersByParentIdToken } from "../controller/members"
import { CatchAsync } from "../utils/error-handler"
import Validate from "../middleware/zod-validate"
import { CreateMemberValidateSchema } from "../models/members"

export default (router: express.Router) => {
    router.get("/get/all/users", CatchAsync(GetAllUsers))
    router.get("/get/user/info/:id", CatchAsync(GetUserInfoById))
    router.get("/get/user/infobytoken", CatchAsync(GetUserInfoByToken))

    // Member
    router.post("/create/member", Validate(CreateMemberValidateSchema), CatchAsync(CreateMember))
    router.get("/get/member/info/:memberId", CatchAsync(GetMemberById))
    router.get("/get/members/byparentId/:parentId", CatchAsync(GetMembersByParentId))
    router.get("/get/members/byparent", CatchAsync(GetMembersByParentIdToken))
}