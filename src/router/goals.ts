import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { CreateGoal, GetGoals, GetGoalById, UpdateGoalOrders } from "../controller/goals"

const WITH_TOKEN = (router: express.Router) => {
    router.post("/goals/create", CatchAsync(CreateGoal))
    router.get("/goals/get/:investorid", CatchAsync(GetGoals))
    router.get("/goals/getbyid/:goalid", CatchAsync(GetGoalById))
    router.patch("/goals/update-orders/:goalid", CatchAsync(UpdateGoalOrders))
}

export default { WITH_TOKEN }
