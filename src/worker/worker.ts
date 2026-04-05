import { generateSIPInstallments } from "./sip-worker";
import { cleanupPendingMedia } from "./media-cleanup";
import cron from "node-cron";

const StartWorker = () => {
    console.log("Worker started and scheduled tasks are set up.");
    cron.schedule("0 * * * *", async () => {
        await generateSIPInstallments();
    });

    // Cleanup pending media daily at midnight
    cron.schedule("0 0 * * *", async () => {
        await cleanupPendingMedia();
    });
}

export { StartWorker }