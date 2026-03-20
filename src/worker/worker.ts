import { activateCreatedSIPOrders, generateSIPInstallments } from "./sip-worker";
import cron from "node-cron";

const StartWorker = () => {
    console.log("Worker started and scheduled tasks are set up.");
    cron.schedule("*/15 * * * *", async () => {
        await activateCreatedSIPOrders();
        await generateSIPInstallments();
    });
}

export { StartWorker }