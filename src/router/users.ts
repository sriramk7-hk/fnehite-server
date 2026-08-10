import express from "express"
import { GetAllUsers, GetUserInfoById, GetUserInfoByToken } from "../controller/users"
import { CreateMember, GetMemberById, GetMembersByParentId, GetMembersByParentIdToken, UpdateMember, RequestPhotoUpload, ConfirmPhotoUpload, GetGuardianCandidates } from "../controller/members"
import { CreateNominee, UpdateNominee, GetNomineesByMember, DeactivateNominee } from "../controller/nominees"
import { CatchAsync } from "../utils/error-handler"
import Validate from "../middleware/zod-validate"
import { CreateMemberValidateSchema } from "../models/members"
import { CreateNomineeValidateSchema, UpdateNomineeValidateSchema } from "../models/investormasters/relatedparties"

export default (router: express.Router) => {
    router.get("/get/all/users", CatchAsync(GetAllUsers))
    router.get("/get/user/info/:id", CatchAsync(GetUserInfoById))
    router.get("/get/user/infobytoken", CatchAsync(GetUserInfoByToken))

    // Member
    router.post("/create/member", Validate(CreateMemberValidateSchema), CatchAsync(CreateMember))
    router.patch("/update/member/:memberId", CatchAsync(UpdateMember))
    router.get("/get/member/info/:memberId", CatchAsync(GetMemberById))
    router.get("/get/members/byparentId/:parentId", CatchAsync(GetMembersByParentId))
    router.get("/get/members/byparent", CatchAsync(GetMembersByParentIdToken))
    router.get("/get/guardian/candidates", CatchAsync(GetGuardianCandidates))

    // Contacts
    // router.delete("/delete/email/:emailId", CatchAsync(DeleteEmail))
    // router.delete("/delete/phone/:phoneId", CatchAsync(DeletePhone))

    // Profile Photo
    router.post("/members/request-photo-upload", CatchAsync(RequestPhotoUpload))
    router.post("/members/confirm-photo-upload", CatchAsync(ConfirmPhotoUpload))

    // Nominees
    router.post("/create/nominee", Validate(CreateNomineeValidateSchema), CatchAsync(CreateNominee))
    router.patch("/update/nominee/:id", Validate(UpdateNomineeValidateSchema), CatchAsync(UpdateNominee))
    router.get("/get/nominees/:memberId", CatchAsync(GetNomineesByMember))
    router.patch("/deactivate/nominee/:id", CatchAsync(DeactivateNominee))
}