import { activateCreatedSIPOrders, generateSIPInstallments } from "./sip-worker";
import cron from "node-cron";

// Schedule the SIP activation worker to run every hour
cron.schedule("0 * * * *", async () => {
	await activateCreatedSIPOrders();
    await generateSIPInstallments();
});
