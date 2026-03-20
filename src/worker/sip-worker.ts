import { getCreatedSIPOrders, getActiveSIPOrders } from "../models/transactionmasters/ordermaster";
import { logger } from "../utils/logger";
import { ActivateSIPOrder, GenerateSIPInstallment } from "../logic/orders";

// Activates SIP orders in 'created' state by setting transactionPlanStatus to 'active'
export async function activateCreatedSIPOrders() {
	try {
		// Find SIP orders with transactionPlanStatus 'created'
		const createdOrders = await getCreatedSIPOrders()

        createdOrders.forEach( async (order: any) => {
            await ActivateSIPOrder(order);
            
            logger.info(`Activating SIP Order ID: ${order._id}, Investor ID: ${order.investorId}, Placed At: ${order.placedAt}`);
        })
	} catch (err) {
		logger.error("Error activating SIP orders:", err);
	}
}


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