import { getCreatedSIPOrders, getActiveSIPOrders } from "../models/transactionmasters/ordermaster";
import { logger } from "../utils/logger";
import { GenerateSIPInstallment } from "../logic/orders";


export async function generateSIPInstallments() {
    try {
        const activeOrders = await getActiveSIPOrders();

        console.log(`Found ${activeOrders.length} active SIP orders to process for installment generation.`);

        activeOrders.forEach( async (order: any) => {
            await GenerateSIPInstallment(order);
            logger.info(`Generating installment for SIP Order ID: ${order._id}, Investor ID: ${order.investorId}, Next Installment Date: ${order.sipDetails.nextInstallmentDate}`);
        })
    } catch (err) {
        logger.error("Error generating SIP installments:", err);
    }
    
}