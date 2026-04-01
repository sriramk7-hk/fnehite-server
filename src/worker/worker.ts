import { generateSIPInstallments } from "./sip-worker";
import cron from "node-cron";

const StartWorker = () => {
    console.log("Worker started and scheduled tasks are set up.");
    cron.schedule("0 * * * *", async () => {
        await generateSIPInstallments();
    });
}

export { StartWorker }