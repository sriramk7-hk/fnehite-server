import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import crypto from "crypto";
import { createWebhooksNotification, getWebhooksNotificationsByEventUrl, updateWebhooksNotificationStatus } from "../../models/webhooksnotification";

export async function createWebhook(url: string, event: string) {
  try {

    let existingWebhook = await getWebhooksNotificationsByEventUrl(event);
    if (existingWebhook) {
        if (existingWebhook.url === url && existingWebhook.status === fintechPrimitives.ENABLED) {
          // console.log("Webhook already exists with the same URL and is enabled. No action needed.");
          return existingWebhook;
        }
        // console.log("Updating existing webhook with new URL and enabling it.");
        const res = await FintechPrimitivesServiceClient.put(
            fintechPrimitives.ENDPOINTS.UPDATE_NOTIFICATION_WEBHOOK(existingWebhook?.webhooksMasterId || ""),
            { url, status: fintechPrimitives.ENABLED }
        );
        await updateWebhooksNotificationStatus(String(existingWebhook?._id), { url, status: fintechPrimitives.ENABLED, event, webhooksMasterId: res?.data?.id || "" });
    } else {
        const res = await FintechPrimitivesServiceClient.post(
            fintechPrimitives.ENDPOINTS.CREATE_NOTIFICATION_WEBHOOK,
            { url, event, status: fintechPrimitives.ENABLED }
        );
        // console.log("Webhook creation response from Fintech Primitives:", res.data);
        if (res && res.data && res.data.id) {
            await createWebhooksNotification({ webhooksMasterId: res.data.id, url, event, status: fintechPrimitives.ENABLED })
            return res.data;
        }
    }
    
  } catch (error: any) {
    console.error("Error creating webhook:", error.response?.data);
    // throw new Error('"Failed to create webhook');
  }

}

export async function syncNotificationsFromThirdParty() {
  try {
    let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_ALL_NOTIFICATION_WEBHOOKS);
    let thirdPartyWebhooks = res?.data?.data || [];

    console.log("Third-party webhooks fetched:", thirdPartyWebhooks);

    for (const webhook of thirdPartyWebhooks) {
        let existingWebhook = await getWebhooksNotificationsByEventUrl(webhook.event);
        if (existingWebhook) {
            if (existingWebhook.url !== webhook.url || existingWebhook.status !== webhook.status) {
                await updateWebhooksNotificationStatus(String(existingWebhook._id), { url: webhook.url, status: webhook.status, event: webhook.event, webhooksMasterId: webhook.id });
                // console.log(`Updated existing webhook for event ${webhook.event} with new URL and status.`);
            }
        } else {
            await createWebhooksNotification({ webhooksMasterId: webhook.id, url: webhook.url, event: webhook.event, status: webhook.status });
            // console.log(`Created new webhook for event ${webhook.event} from third-party data.`);
        }
    }
  } catch (error: any) {
    console.error("Error creating webhook:", error.response?.data);
  }
}

export const extractSignature = (fpSignatureHeader: string) => {
  return fpSignatureHeader.split(":")[1];
};

export const generateSignature = (payload: string, hmacKey: string) => {
  const hmac = crypto.createHmac("sha256", hmacKey);
  hmac.update(JSON.stringify(payload));
  const signature = hmac.digest("base64");
  return signature;
};