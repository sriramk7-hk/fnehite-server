import { GOAL_STATUS } from "../enums/investormasters";
import { ORDER_STATUS, ORDER_TYPE } from "../enums/transaction";
import { 
    getOrdersByGoalIds, 
    unassignOrdersFromGoal, 
    getSuccessfulChildOrdersBySIPPlanOrderIds 
} from "../models/transactionmasters/ordermaster";
import { logger } from "../utils/logger";

/**
 * Finalizes a goal by capturing a snapshot of its fund-wise contributions,
 * updating its status (ACHIEVED or CANCELLED), and unlinking associated orders.
 * 
 * @param goal The Goal document (with contributions field)
 * @param finalStatus The targeted status (e.g., GOAL_STATUS.ACHIEVED or CANCELLED)
 * @param date The completion or cancellation date
 * @param preFetchedOrders Optional list of linked orders (for bulk worker efficiency)
 * @param preFetchedChildOrders Optional list of SIP installment orders (for bulk worker efficiency)
 */
export async function finalizeGoalSnapshot(
    goal: any, 
    finalStatus: string, 
    date: Date,
    preFetchedOrders?: any[],
    preFetchedChildOrders?: any[]
) {
    const goalIdStr = String(goal._id);
    
    // 1. Fetch/Filter linked orders
    let goalOrders = preFetchedOrders 
        ? preFetchedOrders.filter(o => String(o.goalId) === goalIdStr)
        : await getOrdersByGoalIds([goalIdStr]);

    const contributionsMap = new Map<string, number>();
    const sipOrderIds = goalOrders
        .filter(o => o.orderType === ORDER_TYPE.SIP)
        .map(o => String(o._id));

    // 2. Fetch/Filter SIP child orders if needed
    let childOrdersForGoal: any[] = [];
    if (preFetchedChildOrders) {
        childOrdersForGoal = preFetchedChildOrders.filter(c => sipOrderIds.includes(String(c.sipPlanOrderId)));
    } else if (sipOrderIds.length > 0) {
        childOrdersForGoal = await getSuccessfulChildOrdersBySIPPlanOrderIds(sipOrderIds);
    }

    // 3. Aggregate Contributions
    for (const order of goalOrders) {
        if (order.orderType === ORDER_TYPE.SIP) {
            const children = childOrdersForGoal.filter(c => String(c.sipPlanOrderId) === String(order._id));
            
            for (const child of children) {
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

    // 4. Update Goal Record
    goal.contributions = Array.from(contributionsMap.entries()).map(([fundName, amountContributed]) => ({
        fundName,
        amountContributed
    })) as any;

    goal.goalStatus = finalStatus;
    goal.completionDate = finalStatus === GOAL_STATUS.ACHIEVED ? date : undefined;
    goal.cancelledDate = finalStatus === GOAL_STATUS.CANCELLED ? date : undefined;
    goal.isOverdue = false;

    await goal.save();

    // 5. Unlink Orders (without decrementing current amount as goal history is archived)
    const orderIds = goalOrders.map(o => String(o._id));
    if (orderIds.length > 0) {
        await unassignOrdersFromGoal(orderIds, goalIdStr, false);
    }

    logger.info(`Goal finalization complete: ${goalIdStr} status set to ${finalStatus}`);
    return goal;
}
