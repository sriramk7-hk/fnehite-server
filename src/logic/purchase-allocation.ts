import { ORDER_STATUS, PAYMENT_STATUS } from "../enums/transaction";

export function parseScheduledOn(value: unknown): Date | null {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(value + "T00:00:00.000Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function scheduledOnDate(value: unknown): string | null {
    if (typeof value === "string" && parseScheduledOn(value)) return value;
    if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString().slice(0, 10);
    return null;
}

export function allocationState(order: any, payment: any) {
    return {
        isAwaitingUnitsAllocation: order?.status === ORDER_STATUS.SUBMITTED && payment?.status === PAYMENT_STATUS.SUCCESS,
        scheduledOn: scheduledOnDate(order?.scheduledOn),
    };
}

export function purchaseStatus(orders: any[], payment: any) {
    const children = orders.map(order => ({
        orderId: String(order._id), orderStatus: order.status,
        ...allocationState(order, payment),
    }));
    const dates = children.filter(order => order.isAwaitingUnitsAllocation).map(order => order.scheduledOn);
    const complete = orders.length > 0 && orders.every(order => order.status === ORDER_STATUS.SUCCESSFUL);
    return {
        isPaymentSuccess: payment?.status === PAYMENT_STATUS.SUCCESS,
        isPaymentFailed: payment?.status === PAYMENT_STATUS.FAILED,
        isPaymentPending: Boolean(payment && ![PAYMENT_STATUS.SUCCESS, PAYMENT_STATUS.FAILED].includes(payment.status)),
        isOrderSuccess: complete, isOrderComplete: complete,
        isAwaitingUnitsAllocation: dates.length > 0,
        scheduledOn: dates.length > 0 && dates.every(date => date && date === dates[0]) ? dates[0] : null,
        orders: children,
    };
}
