import { allocationState, purchaseStatus } from "./purchase-allocation";
import { formatISODate, calibrateSIP } from "../utils/util"
import { updateOrderById, createOrder, getOrderById } from "../models/transactionmasters/ordermaster"
import { TRANSACTION_PLAN_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE, ORDER_STATUS_TEXT, TRANSACTION_PLAN_LABELS, ORDER_STATUS, PAYMENT_STATUS, ORDER_TYPE } from "../enums/transaction";
import { createTransaction } from "../models/transactionmasters/transactionmaster";
import { addDays, getDay, getMonth, getYear, isAfter, format, isEqual } from 'date-fns';
import { SIP_FREQUENCY } from "../enums/funds";
import { AppError } from "../utils/error-handler";
import HttpStatus from 'http-status';
import { addToHolding } from "../models/investormasters/holdingsmaster";
import { logger } from "../utils/logger";
import { generateSIPInstallment, updateMFOrder } from "../utils/purchases/mfpurchases";
import { GOAL_STATUS } from "../enums/investormasters";

/**
 * Calculates the next installment date for a SIP order.
 * @param {Date} fromDate - The date to start calculation from (usually today or last installment date)
 * @param {string} frequency - SIP frequency (daily, day_in_a_week, four_times_a_month, day_in_a_fortnight, twice_a_month, monthly, quarterly, half-yearly, yearly)
 * @param {number} installmentDay - The day of week (1-5 for Mon-Fri) or day of month (1-28)
 * @param {Set<string>} businessDays - Set of YYYY-MM-DD strings representing market holidays (optional)
 * @returns {Date} - The next installment date (adjusted for holidays if businessDays provided)
 */
export function getNextInstallmentDate(fromDate: Date, frequency: string, installmentDay: number, businessDays?: Set<string>): Date {
    let nextDate: Date = new Date(fromDate);
    const isHoliday = (date: Date) => businessDays && businessDays.has(format(date, 'yyyy-MM-dd'));
    const adjustToNextBusinessDay = (date: Date) => {
        let d = new Date(date);
        while (isHoliday(d)) {
            d = addDays(d, 1);
        }
        return d;
    };

    switch (frequency) {
        case SIP_FREQUENCY.DAILY:
            // Next business day
            nextDate = addDays(nextDate, 1);
            nextDate = adjustToNextBusinessDay(nextDate);
            break;
        case SIP_FREQUENCY.DAY_IN_A_WEEK:
            // 1=Monday, ..., 5=Friday
            let dayOfWeek = getDay(nextDate);
            let targetDay = installmentDay;
            // JS: 0=Sunday, 1=Monday, ..., 6=Saturday
            let jsTargetDay = targetDay % 7;
            let daysToAdd = (jsTargetDay - dayOfWeek + 7) % 7;
            if (daysToAdd === 0) daysToAdd = 7;
            nextDate = addDays(nextDate, daysToAdd);
            nextDate = adjustToNextBusinessDay(nextDate);
            break;
        case SIP_FREQUENCY.FOUR_TIMES_A_MONTH:
            // 4 fixed days per month: 1, 8, 15, 22
            {
                const days = [1, 8, 15, 22];
                let month = getMonth(nextDate);
                let year = getYear(nextDate);
                let candidates = days.map(d => new Date(year, month, d)).filter(d => isAfter(d, nextDate));
                if (candidates.length === 0) {
                    // Next month
                    month = (month + 1) % 12;
                    if (month === 0) year += 1;
                    candidates = days.map(d => new Date(year, month, d));
                }
                nextDate = candidates[0] || new Date(year, month, installmentDay);
                nextDate = adjustToNextBusinessDay(nextDate);
            }
            break;
        case SIP_FREQUENCY.DAY_IN_A_FORTNIGHT:
            // Every alternate week on selected weekday (1-5)
            {
                let dayOfWeek = getDay(nextDate);
                let jsTargetDay = installmentDay % 7;
                let daysToAdd = (jsTargetDay - dayOfWeek + 7) % 7;
                if (daysToAdd === 0) daysToAdd = 7;
                nextDate = addDays(nextDate, daysToAdd + 7); // alternate week
                nextDate = adjustToNextBusinessDay(nextDate);
            }
            break;
        case SIP_FREQUENCY.TWICE_A_MONTH:
            // 8th and 22nd of each month
            {
                const days = [8, 22];
                let month = getMonth(nextDate);
                let year = getYear(nextDate);
                let candidates = days.map(d => new Date(year, month, d)).filter(d => isAfter(d, nextDate));
                if (candidates.length === 0) {
                    // Next month
                    month = (month + 1) % 12;
                    if (month === 0) year += 1;
                    candidates = days.map(d => new Date(year, month, d));
                }
                nextDate = candidates[0] || new Date(year, month, installmentDay);
                nextDate = adjustToNextBusinessDay(nextDate);
            }
            break;
        case SIP_FREQUENCY.MONTHLY:
            {
                let month = getMonth(nextDate) + 1;
                let year = getYear(nextDate);
                let day = installmentDay;
                if (day > 28) day = 1; // fallback for months without 29-31
                let candidate = new Date(year, month, day);
                if (!isAfter(candidate, nextDate)) {
                    // Next month
                    month = (month + 1) % 12;
                    if (month === 0) year += 1;
                    candidate = new Date(year, month, day);
                }
                nextDate = candidate;
                nextDate = adjustToNextBusinessDay(nextDate);
            }
            break;
        case SIP_FREQUENCY.QUARTERLY:
            {
                let month = getMonth(nextDate);
                let year = getYear(nextDate);
                let day = installmentDay > 28 ? 1 : installmentDay;
                let candidate = new Date(year, month + 3, day);
                nextDate = candidate;
                nextDate = adjustToNextBusinessDay(nextDate);
            }
            break;
        case SIP_FREQUENCY.HALF_YEARLY:
            {
                let month = getMonth(nextDate);
                let year = getYear(nextDate);
                let day = installmentDay > 28 ? 1 : installmentDay;
                let candidate = new Date(year, month + 6, day);
                nextDate = candidate;
                nextDate = adjustToNextBusinessDay(nextDate);
            }
            break;
        case SIP_FREQUENCY.YEARLY:
            {
                let month = getMonth(nextDate);
                let year = getYear(nextDate) + 1;
                let day = installmentDay > 28 ? 1 : installmentDay;
                let candidate = new Date(year, month, day);
                nextDate = candidate;
                nextDate = adjustToNextBusinessDay(nextDate);
            }
            break;
        default:
            throw new AppError('Unsupported frequency: ' + frequency, HttpStatus.BAD_REQUEST);
    }
    return nextDate;
}

export const TransformSIPOrders = (plans: any, orders: any, transactions: any) => {
    return plans.map((plan: any) => {

        let childOrders = orders.filter((od: any) => String(od.sipPlanOrderId) === String(plan._id));
        let childOrderIds = new Set(childOrders.map((od: any) => String(od._id)));

        let transactionForOrder = transactions.filter((tx: any) => childOrderIds.has(String(tx.orderId)));

        return {
            id: plan?._id,
            isActive: plan?.sipDetails.isActive ? true : false,
            funds: plan?.items.map((item: any) => ({
                logo: item?.fundId?.amcId?.image,
                name: item?.fundId?.schemeName,
                amount: parseFloat(item?.amount),
            })),
            statusText: TRANSACTION_PLAN_LABELS[plan?.transactionPlanStatus] || plan?.transactionPlanStatus,
            status: plan?.transactionPlanStatus,
            isReviewCompleted: plan.transactionPlanStatus === TRANSACTION_PLAN_STATUS.REVIEW_COMPLETED ? true : false,
            isConsentUpdated: !!plan?.isConsentUpdated,
            lastInstallmentDate: plan?.sipDetails.lastInstallmentDate,
            nextInstallmentDate: plan?.sipDetails.nextInstallmentDate,
            numberOfInstallments: plan?.sipDetails.totalInstallments,
            completedInstallments: plan?.sipDetails.filledInstallments,
            transactions: transactionForOrder && transactionForOrder.length > 0 ? transactionForOrder.map((tx: any) => ({
                amount: parseFloat(tx?.amount),
                statusText: tx?.status,
                paymentStatus: tx?.paymentId?.status,
                date: formatISODate(tx?.placedAt),
                placedAt: tx?.placedAt
            })).sort((a: any, b: any) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()) : [],
            isLinkedToGoal: !!plan?.goalId,
            goalName: plan?.goalId?.goalName || "",
            placedAt: plan?.placedAt
        }
    })
}

export const GenerateSIPInstallment = async (order: any) => {

    try {
        console.log(`Proc essing SIP Order ID: ${order._id}, Investor ID: ${order.investorId}, Current Installments Filled: ${order.sipDetails.filledInstallments}/${order.sipDetails.totalInstallments}`);
        let nextInstallmentDateFromDBRaw = order.sipDetails.nextInstallmentDate;
        let nextInstallmentDateFromDB = format(nextInstallmentDateFromDBRaw, 'yyyy-MM-dd');
        const today = format(new Date(), 'yyyy-MM-dd');
        let calculatedNextInstallmentDate = getNextInstallmentDate(
            order.sipDetails.filledInstallments === 0 ? new Date() : order.sipDetails.lastInstallmentDate,
            order.sipDetails.frequency, order.sipDetails.installmentDay);

        console.log(`Calculated next installment date for Order ID: ${order._id} is ${format(calculatedNextInstallmentDate, 'yyyy-MM-dd')}`);

        // If next installment is in the past, calibrate first
        if (isAfter(today, nextInstallmentDateFromDB)) {
            logger.info(`Next installment date ${nextInstallmentDateFromDB} is in the past for order ID: ${order._id}. Calibrating...`);
            await calibrateSIP(order.mfPurchasePlanReferenceId);

            // Reload order to get updated dates/installments
            const updatedOrder = await getOrderById(String(order._id));
            if (!updatedOrder) {
                logger.error(`Could not reload order ${order._id} after calibration`);
                return;
            }
            order = updatedOrder;
            nextInstallmentDateFromDB = format(order.sipDetails.nextInstallmentDate, 'yyyy-MM-dd');

            // Re-calculate based on updated order
            calculatedNextInstallmentDate = getNextInstallmentDate(
                order.sipDetails.filledInstallments === 0 ? new Date() : order.sipDetails.lastInstallmentDate,
                order.sipDetails.frequency, order.sipDetails.installmentDay);
        }

        if (isAfter(nextInstallmentDateFromDB, today)) {
            logger.warn(`Next installment date ${nextInstallmentDateFromDB} is in the future for order ID: ${order._id}. Skipping installment generation.`);
            return;
        }

        if (isEqual(nextInstallmentDateFromDB, today)) {
            let isAllInstallmentsFilled = order.sipDetails.filledInstallments + 1 >= order.sipDetails.totalInstallments;

            let installment = await generateSIPInstallment({
                plan: order?.mfPurchasePlanReferenceId
            })

            logger.info("Generated Installment", installment)

            if (installment && installment?.id) {
                await updateOrderById(order._id, {
                    "sipDetails.lastInstallmentDate": order.sipDetails.nextInstallmentDate,
                    "sipDetails.nextInstallmentDate": calculatedNextInstallmentDate,
                    "sipDetails.filledInstallments": order.sipDetails.filledInstallments + 1,
                    "sipDetails.isActive": isAllInstallmentsFilled ? false : true,
                    transactionPlanStatus: isAllInstallmentsFilled ? TRANSACTION_PLAN_STATUS.COMPLETED : TRANSACTION_PLAN_STATUS.ACTIVE
                });

                let subOrder = await createOrder({
                    investorId: order.investorId,
                    orderType: ORDER_TYPE.LUMPSUM,
                    totalAmount: installment?.amount,
                    isSIPPlanOrder: true,
                    sipPlanOrderId: order._id,
                    status: installment?.state,
                    items: order?.items
                })

                if (subOrder) {
                    await createTransaction({
                        orderId: subOrder._id,
                        investorId: subOrder.investorId,
                        fundId: subOrder.items?.[0]?.fundId,
                        amount: subOrder.items?.[0]?.amount,
                        transactionType: TRANSACTION_TYPE.BUY,
                        status: TRANSACTION_STATUS.PENDING,
                        mfPurchaseReferenceId: installment?.id,
                        mfPurchaseOldReferenceId: installment?.old_id,
                    })
                }

                await updateMFOrder({
                    id: installment?.id,
                    state: ORDER_STATUS.CONFIRMED
                })
            }

        } else {
            logger.warn(`Calculated next installment date ${format(calculatedNextInstallmentDate, 'yyyy-MM-dd')} does not match today's date for order ID: ${order._id}. Skipping installment generation.`);
            return;
        }
    } catch (err: any) {

    }

}

export const TransformPendingOrders = (orders: any, transactions: any) => {

    let processedOrders: any = []
    let bundlesMap = new Map();

    orders.map((order: any) => {

        let item = order?.items?.[0] || {}
        let transactionForOrder = transactions.find((tx: any) => String(tx.orderId) === String(order._id))

        if (transactionForOrder && transactionForOrder.transactionType === TRANSACTION_TYPE.BUY) {

            if (order.uniqueBundleOrderId) {
                const fundData = {
                    orderId: String(order._id),
                    orderStatus: order.status,
                    ...allocationState(order, transactionForOrder?.paymentId),
                    logo: item?.fundId?.amcId?.image,
                    fundName: item?.fundId?.schemeName || "Unknown Fund",
                    status: ORDER_STATUS_TEXT[order.status] || order.status,
                    amount: parseFloat(String(order.totalAmount || 0))
                };

                if (bundlesMap.has(order.uniqueBundleOrderId)) {
                    let existing = bundlesMap.get(order.uniqueBundleOrderId);
                    existing.amount += parseFloat(String(order.totalAmount || 0));
                    existing.orders.push(fundData);
                    // A bundle is considered "consent updated" only if all its constituent orders are.
                    if (!order.isConsentUpdated) existing.isConsentUpdated = false;
                } else {
                    bundlesMap.set(order.uniqueBundleOrderId, {
                        isBundleOrder: true,
                        orderId: order.uniqueBundleOrderId,
                        transactionId: null,
                        logo: item?.fundId?.amcId?.image,
                        fundName: order.bundleId?.schemeName || "Bundle Purchase",
                        fundId: order.bundleId?._id || order.bundleId,
                        amount: parseFloat(String(order.totalAmount || 0)),
                        statusText: ORDER_STATUS_TEXT[order.status] || order.status,
                        orderStatus: order.status,
                        isConsentUpdated: !!order.isConsentUpdated,
                        isPending: order.status === ORDER_STATUS.PENDING,
                        isFailed: order.status === ORDER_STATUS.FAILED,
                        isPaymentCompleted: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.SUCCESS,
                        isPaymentPending: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.PENDING,
                        isPaymentFailed: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.FAILED,
                        investmentType: order.orderType,
                        isLinkedToGoal: !!order?.goalId,
                        goalName: order?.goalId?.goalName || "",
                        date: order?.placedAt,
                        orders: [fundData]
                    });
                }
            } else {
                processedOrders.push({
                    orderId: order?._id,
                    ...allocationState(order, transactionForOrder?.paymentId),
                    transactionId: transactionForOrder?._id || "",
                    fundName: item?.fundId?.schemeName,
                    fundId: item?.fundId?._id,
                    logo: item?.fundId?.amcId?.image,
                    amount: parseFloat(String(item?.amount || order.totalAmount)),
                    statusText: ORDER_STATUS_TEXT[order.status] || order.status,
                    status: order.status,
                    orderStatus: order.status,
                    isConsentUpdated: !!order.isConsentUpdated,
                    isPending: order.status === ORDER_STATUS.PENDING,
                    isFailed: order.status === ORDER_STATUS.FAILED,
                    isPaymentCompleted: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.SUCCESS,
                    isPaymentPending: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.PENDING,
                    isPaymentFailed: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.FAILED,
                    investmentType: order.orderType,
                    isLinkedToGoal: !!order?.goalId,
                    goalName: order?.goalId?.goalName || "",
                    date: order?.placedAt,
                    isSIPPlanOrder: order?.isSIPPlanOrder
                })
            }
        }
    })

    for (let bundleOrder of bundlesMap.values()) {
        const children = orders.filter((order: any) => order.uniqueBundleOrderId === bundleOrder.orderId);
        const payment = transactions.find((tx: any) => children.some((child: any) => String(child._id) === String(tx.orderId)))?.paymentId;
        const aggregate = purchaseStatus(children, payment);
        bundleOrder.isAwaitingUnitsAllocation = aggregate.isAwaitingUnitsAllocation;
        bundleOrder.scheduledOn = aggregate.scheduledOn;
        bundleOrder.isFailed = children.some((order: any) => order.status === ORDER_STATUS.FAILED);
        bundleOrder.isPending = children.some((order: any) => order.status === ORDER_STATUS.PENDING);
        bundleOrder.orderStatus = bundleOrder.isFailed ? ORDER_STATUS.FAILED
            : aggregate.isAwaitingUnitsAllocation ? ORDER_STATUS.SUBMITTED
            : children.every((order: any) => order.status === children[0]?.status) ? children[0]?.status : "processing";
        bundleOrder.statusText = ORDER_STATUS_TEXT[bundleOrder.orderStatus] || "Processing";
        processedOrders.push(bundleOrder);
    }

    processedOrders.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return processedOrders;
}

export const TransformLinkableOrders = (orders: any) => {
    let transformedOrders = [] as any

    orders.map((order: any) => {
        let item = order?.items?.[0]

        if (order?.orderType === ORDER_TYPE.LUMPSUM && !order?.isSIPPlanOrder) {
            transformedOrders.push({
                orderId: order?._id,
                fundName: item?.fundId?.schemeName,
                logo: item?.fundId?.amcId?.image,
                amount: parseFloat(String(item?.amount)),
            })
        } else if (order?.orderType === ORDER_TYPE.SIP) {
            transformedOrders.push({
                orderId: order?._id,
                fundName: item?.fundId?.schemeName,
                logo: item?.fundId?.amcId?.image,
                amount: parseFloat(String(item?.amount)),
                isSIP: true,
                sipFrequency: order?.sipDetails?.frequency
            })
        }
    })

    return transformedOrders
}

export const TransformGoalsOrders = (goals: any, orders: any) => {
    let transformedGoals = [] as any

    goals.map((goal: any) => {
        let goalOrders = orders.filter((order: any) => String(order.goalId) === String(goal._id))

        transformedGoals.push({
            goalId: goal?._id,
            goalCategory: goal?.goalCategory,
            goalName: goal?.goalName,
            targetAmount: goal?.targetAmount,
            currentAmount: goal?.currentAmount,
            completedPercentage: Math.round((goal?.currentAmount / goal?.targetAmount) * 100),
            targetDate: goal?.targetDate,
            startDate: goal?.startDate,
            completionDate: goal?.completionDate,
            cancelledDate: goal?.cancelledDate,
            isOverdue: goal?.isOverdue ?? false,
            isAchieved: goal?.goalStatus === GOAL_STATUS.ACHIEVED,
            isCancelled: goal?.goalStatus === GOAL_STATUS.CANCELLED,
            contributions: goal?.contributions && goal.contributions.length > 0
                ? goal.contributions.map((c: any) => ({
                    fundName: c.fundName,
                    amount: c.amountContributed,
                    isSnapshot: true
                }))
                : goalOrders.map((val: any) => {
                    const item = val?.items?.[0]
                    if (val.orderType === ORDER_TYPE.LUMPSUM) {
                        return {
                            orderId: val?._id,
                            date: val?.placedAt,
                            status: val?.status,
                            fundName: item?.fundId?.schemeName,
                            logo: item?.fundId?.amcId?.image,
                            fundId: item?.fundId?._id,
                            amount: parseFloat(String(item?.amount))
                        }
                    } else if (val.orderType === ORDER_TYPE.SIP) {
                        return {
                            orderId: val?._id,
                            amount: parseFloat(String(item?.amount)),
                            date: val?.placedAt,
                            status: val?.status,
                            logo: item?.fundId?.amcId?.image,
                            fundName: item?.fundId?.schemeName,
                            fundId: item?.fundId?._id,
                            isSIP: true,
                            sipFrequency: val?.sipDetails?.frequency
                        }
                    }
                })
        })
    })

    return transformedGoals;
}