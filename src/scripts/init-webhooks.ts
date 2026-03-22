import { createWebhook } from "../utils/events/webooks";
import { MANDATE_EVENTS } from "../webhooks/mandate";
import { PURCHASE_EVENTS } from "../webhooks/purchases";
import fintechPrimitives from "../constants/fintech-primitives";

const ALL_EVENTS_WITH_URLS = [
    { event: MANDATE_EVENTS.MANDATE_APPROVED, url: fintechPrimitives.WEBHOOKS_URLS.MANDATE },
    { event: MANDATE_EVENTS.MANDATE_REJECTED, url: fintechPrimitives.WEBHOOKS_URLS.MANDATE },
    { event: MANDATE_EVENTS.MANDATE_CANCELLED, url: fintechPrimitives.WEBHOOKS_URLS.MANDATE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_SUBMITTED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_CONFIRMED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_REVIEW_COMPLETED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_CANCELLED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_REVERSED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE },
    { event: PURCHASE_EVENTS.MF_PURCHASE_FAILED, url: fintechPrimitives.WEBHOOKS_URLS.PURCHASE }
]

export async function RegisterWebhooks() {
    for (const { event, url } of ALL_EVENTS_WITH_URLS) {
        try {
            setTimeout(async () => {
                console.log(`Webhook for event ${event} initialized successfully.`);
                await createWebhook(url, event);
            }, 2000);

            
        } catch (err) {
            // console.error(`Error initializing webhook for event ${event}:`, err);
        }
    }
}

RegisterWebhooks();