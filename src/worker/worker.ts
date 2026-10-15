import cron from "node-cron";
import { logger } from '../utils/logger';
import { expirePendingConsents } from "./consent-expiry";
import { processGoalDeadlines } from "./goal-worker";
import { cleanupPendingMedia } from "./media-cleanup";
import { reconcileOutstandingPayments } from './payment-reconcile';
import { generateSIPInstallments } from "./sip-worker";

const StartWorker = () => {
    console.log("Worker started and scheduled tasks are set up.");
    cron.schedule("0 * * * *", async () => {
        await generateSIPInstallments();
        await processGoalDeadlines();
    });

    cron.schedule('* * * * *', () => reconcileOutstandingPayments().catch(error => logger.error('Payment reconciliation failed', error)));

    // Cleanup pending media daily at midnight
    cron.schedule("0 0 * * *", async () => {
        await cleanupPendingMedia();
    });

    // Expire stale transaction consents every minute and roll back their orders
    cron.schedule("* * * * *", async () => {
        await expirePendingConsents();
    });
}

export { StartWorker };
