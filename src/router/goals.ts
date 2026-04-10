import express from "express"
import { CatchAsync } from "../utils/error-handler"
import { CreateGoal, GetGoals, GetGoalById, UpdateGoalOrders, GetTotalGoalsForInvestor, UpdateGoalTargetDate, GetAchievedGoals, CancelGoal, GetFamilyGoalsOverview, GetInvestorsWithGoalsSummary } from "../controller/goals"

const WITH_TOKEN = (router: express.Router) => {
    router.post("/goals/create", CatchAsync(CreateGoal))
    router.get("/goals/get/:investorid", CatchAsync(GetGoals))
    router.get("/goals/get-achieved/:investorid", CatchAsync(GetAchievedGoals))
    router.get("/goals/getbyid/:goalid", CatchAsync(GetGoalById))
    router.patch("/goals/update-orders/:goalid", CatchAsync(UpdateGoalOrders))
    router.patch("/goals/update-target-date/:goalid", CatchAsync(UpdateGoalTargetDate))
    router.patch("/goals/cancel/:goalid", CatchAsync(CancelGoal))
    router.get("/goals/get-total-goals/:investorid", CatchAsync(GetTotalGoalsForInvestor))
    router.get("/goals/overview", CatchAsync(GetFamilyGoalsOverview))
    router.get("/goals/summary", CatchAsync(GetInvestorsWithGoalsSummary))
}

export default { WITH_TOKEN }
