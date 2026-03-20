import DB from "../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../constants";
import { logger } from "../utils/logger"
import fintechPrimitives from "../constants/fintech-primitives";

const mongoose = DB.getInstance();

const WebhooksEventSchema = new mongoose.Schema({
    webhooksMasterId: { type: String },
    type: { type: String, required: true },
    eventTime: { type: Date, required: true },
    eventData: {
        status: { type: String, required: true },
        id: { type: String, required: true },
    },
}, { timestamps: true })

WebhooksEventSchema.plugin(paginate)

const WebhooksEventModel = mongoose.model(constants.RELATIONAL_DB_NAMES.WEBHOOKS_EVENTS, WebhooksEventSchema);
export default WebhooksEventModel

export const createWebhooksEvent = async (obj: Record<string, any>) => {
    const event = await WebhooksEventModel.create(obj);
    return event;
}

export const getEventByMasterId = (id: string) => {
    return WebhooksEventModel.findOne({ webhooksMasterId: id }).lean();
}