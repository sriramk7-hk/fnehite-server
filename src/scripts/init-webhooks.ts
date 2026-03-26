import { createWebhook, syncNotificationsFromThirdParty } from "../utils/events/webooks";
import { MANDE_EVENTS_URL } from "../webhooks/mandate";
import { PURCHASE_EVENTS_URL } from "../webhooks/purchases";
import { PAYMENT_EVENTS_URL } from "../webhooks/payment";
import { REDEMPTION_EVENTS_URL } from "../webhooks/redemptions";

const ALL_EVENTS_WITH_URLS = [
    ...MANDE_EVENTS_URL, ...PURCHASE_EVENTS_URL, ...PAYMENT_EVENTS_URL, ...REDEMPTION_EVENTS_URL
]

export async function RegisterWebhooks() {
    // await syncNotificationsFromThirdParty();

    for (const { event, url } of ALL_EVENTS_WITH_URLS) {
        try {
            console.log(`Webhook for event ${event} initialized successfully.`);
            await createWebhook(url, event);

        } catch (err) {
            // console.error(`Error initializing webhook for event ${event}:`, err);
        }
    }
}

RegisterWebhooks();