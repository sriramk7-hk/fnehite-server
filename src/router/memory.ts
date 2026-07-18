import express from "express"
import * as memoryController from "../controller/memory"

const WITH_TOKEN = (router: express.Router) => {
    router.post("/memories/request-upload", memoryController.RequestUploadUrl)
    router.post("/memories/confirm-upload", memoryController.ConfirmUpload)
    router.get("/memories/timeline/:investorId", memoryController.GetTimeline)
    router.get("/memories/goal-timeline/:goalId", memoryController.GetGoalTimeline)
    router.get("/memories/order-timeline/:orderId", memoryController.GetOrderTimeline)
    router.get("/memories/overview", memoryController.GetOverview)
    router.get("/memories/family-timeline", memoryController.GetFamilyTimeline)
    router.get("/memories/summary", memoryController.GetSummary)
}

export default { WITH_TOKEN }
