import DB from "../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../constants";
import { logger } from "../utils/logger"
import fintechPrimitives from "../constants/fintech-primitives";

const mongoose = DB.getInstance();

const WebhooksNotificationSchema = new mongoose.Schema({
    webhooksMasterId: { type: String },
    event: { type: String, required: true },
    url: { type: String, required: true },
    status: { type: String, required: true, enum: [fintechPrimitives.ENABLED, fintechPrimitives.DISABLED], default: fintechPrimitives.ENABLED },
}, { timestamps: true })

WebhooksNotificationSchema.plugin(paginate)

const WebhooksNotificationModel = mongoose.model(constants.RELATIONAL_DB_NAMES.WEBHOOKS_NOTIFICATIONS, WebhooksNotificationSchema);
export default WebhooksNotificationModel

export const createWebhooksNotification = async (obj: Record<string, any>) => {
    const notification = await WebhooksNotificationModel.create(obj);
    return notification;
}

export const getWebhooksNotificationByMasterId = async (webhooksMasterId: string) => {
    return await WebhooksNotificationModel.findOne({ webhooksMasterId });
}

export const getWebhooksNotificationsByEventUrl = async (event: string) => {
    return await WebhooksNotificationModel.findOne({ event });
}

export const updateWebhooksNotificationStatus = async (id: string, payload: Record<string, any>) => {
    let ObjId = DB.getObjectId(id);
    return await WebhooksNotificationModel.findOneAndUpdate({ _id: ObjId }, { ...payload }, { new: true });
}