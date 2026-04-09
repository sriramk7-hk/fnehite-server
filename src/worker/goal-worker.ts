import { getActiveGoalsPassingDeadline } from "../models/investormasters/goalmaster";
import { GOAL_STATUS } from "../enums/investormasters";
import { logger } from "../utils/logger";
import {
    getOrdersByGoalIds,
    unassignOrdersFromGoal,
    getSuccessfulChildOrdersBySIPPlanOrderIds
} from "../models/transactionmasters/ordermaster";
import { ORDER_STATUS, ORDER_TYPE } from "../enums/transaction";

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

            // Phase 4: Process achieved goals using in-memory data filtering
            for (const goal of achievedGoals) {
                const goalIdStr = String(goal._id);
                const goalOrders = allLinkedOrders.filter(o => String(o.goalId) === goalIdStr);

                const contributionsMap = new Map<string, number>();

                for (const order of goalOrders) {
                    if (order.orderType === ORDER_TYPE.SIP) {
                        // Filter pre-fetched child orders for this specific SIP
                        const childOrders = allChildOrders.filter(c => String(c.sipPlanOrderId) === String(order._id));

                        for (const child of childOrders) {
                            const schemeName = (child.items?.[0]?.fundId as any)?.schemeName || "Unknown Fund";
                            const amount = parseFloat(child.totalAmount?.toString() || "0");
                            contributionsMap.set(schemeName, (contributionsMap.get(schemeName) || 0) + amount);
                        }
                    } else if (order.orderType === ORDER_TYPE.LUMPSUM && order.status === ORDER_STATUS.SUCCESSFUL) {
                        const schemeName = (order.items?.[0]?.fundId as any)?.schemeName || "Unknown Fund";
                        const amount = parseFloat(order.totalAmount?.toString() || "0");
                        contributionsMap.set(schemeName, (contributionsMap.get(schemeName) || 0) + amount);
                    }
                }

                // Map aggregated totals to the goal snapshot
                goal.contributions = Array.from(contributionsMap.entries()).map(([fundName, amountContributed]) => ({
                    fundName,
                    amountContributed
                })) as any;

                goal.goalStatus = GOAL_STATUS.ACHIEVED;
                goal.completionDate = currentDate;
                goal.isOverdue = false;

                await goal.save();

                // Unlink orders after saving the snapshot (pass false to prevent currentAmount decrement)
                const orderIds = goalOrders.map(o => String(o._id));
                if (orderIds.length > 0) {
                    await unassignOrdersFromGoal(orderIds, goalIdStr, false);
                }

                logger.info(`Goal ACHIEVED & snapshotted: ${goalIdStr}.`);
            }
        }
    } catch (err) {
        logger.error("Error in optimized chronological goal processing:", err);
    }
}
