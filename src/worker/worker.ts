import { generateSIPInstallments } from "./sip-worker";
import { cleanupPendingMedia } from "./media-cleanup";
import { processGoalDeadlines } from "./goal-worker";
import { expirePendingConsents } from "./consent-expiry";
import cron from "node-cron";

const StartWorker = () => {
    console.log("Worker started and scheduled tasks are set up.");
    cron.schedule("0 * * * *", async () => {
        await generateSIPInstallments();
        await processGoalDeadlines();
    });

    // Cleanup pending media daily at midnight
    cron.schedule("0 0 * * *", async () => {
        await cleanupPendingMedia();
    });

    // Expire stale transaction consents every minute and roll back their orders
    cron.schedule("* * * * *", async () => {
        await expirePendingConsents();
    });
}

export { StartWorker }