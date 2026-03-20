import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import { createWebhooksNotification, getWebhooksNotificationsByEventUrl } from "../../models/webhooksnotification";

export async function createWebhook(url: string, event: string) {
  try {

    let existingWebhook = await getWebhooksNotificationsByEventUrl(event);
    if (existingWebhook) {
        console.log("Webhook already exists for this event and URL");
        return existingWebhook; // Return the existing webhook
    }
    const res = await FintechPrimitivesServiceClient.post(
        fintechPrimitives.ENDPOINTS.CREATE_NOTIFICATION_WEBHOOK,
        { url, event, status: fintechPrimitives.ENABLED }
    );

    console.log("Webhook creation response from Fintech Primitives:", res.data);
    if (res && res.data && res.data.id) {
        await createWebhooksNotification({ webhooksMasterId: res.data.id, url, event, status: fintechPrimitives.ENABLED })
        return res.data;

    };
  } catch (error: any) {
    console.error("Error creating webhook:", error?.response?.data?.errors);
    throw new Error(error.response?.data?.message || 'Failed to create webhook');
  }

}