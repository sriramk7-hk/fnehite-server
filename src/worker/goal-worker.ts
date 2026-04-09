import { getActiveGoalsPassingDeadline } from "../models/investormasters/goalmaster";
import { GOAL_STATUS } from "../enums/investormasters";
import { logger } from "../utils/logger";
import { 
    getOrdersByGoalIds, 
    getSuccessfulChildOrdersBySIPPlanOrderIds 
} from "../models/transactionmasters/ordermaster";
import { ORDER_TYPE } from "../enums/transaction";
import { finalizeGoalSnapshot } from "../logic/goals";

export async function processGoalDeadlines() {
    try {
        const currentDate = new Date();
        // Encapsulated helper used to avoid direct model dependency.
        const activeGoals = await getActiveGoalsPassingDeadline(currentDate);

        if (activeGoals.length === 0) return;

        logger.info(`Found ${activeGoals.length} active goals passing operational deadlines. Processing bulk updates...`);

        // Phase 1: Identify achieved vs overdue goals to prepare bulk data fetching
        const achievedGoals = activeGoals.filter(g => (g.currentAmount || 0) >= g.targetAmount);
        const overdueGoals = activeGoals.filter(g => (g.currentAmount || 0) < g.targetAmount);

        // Process Overdue goals immediately (simple update)
        if (overdueGoals.length > 0) {
            for (const goal of overdueGoals) {
                goal.isOverdue = true;
                await goal.save();
            }
            logger.info(`Flagged ${overdueGoals.length} goals as OVERDUE.`);
        }

        if (achievedGoals.length > 0) {
            const achievedGoalIds = achievedGoals.map(g => String(g._id));
            
            // Phase 2: Bulk fetch all linked orders for all achieved goals in one query
            const allLinkedOrders = await getOrdersByGoalIds(achievedGoalIds);

            // Phase 3: Identify SIP orders to bulk fetch their child installments
            const sipOrderIds = allLinkedOrders
                .filter(o => o.orderType === ORDER_TYPE.SIP)
                .map(o => String(o._id));
            
            let allChildOrders: any[] = [];
            if (sipOrderIds.length > 0) {
                allChildOrders = await getSuccessfulChildOrdersBySIPPlanOrderIds(sipOrderIds);
            }

            // Phase 4: Process achieved goals using the shared snapshot logic with pre-fetched data
            for (const goal of achievedGoals) {
                await finalizeGoalSnapshot(
                    goal, 
                    GOAL_STATUS.ACHIEVED, 
                    currentDate, 
                    allLinkedOrders, 
                    allChildOrders
                );
            }
            
            logger.info(`Bulk processing of ${achievedGoals.length} achieved goals complete.`);
        }
    } catch (err) {
        logger.error("Error in optimized chronological goal processing:", err);
    }
}
