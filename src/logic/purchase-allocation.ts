import { ORDER_STATUS, PAYMENT_STATUS } from "../enums/transaction";
import { Types } from "mongoose";

type PurchaseAllocationPayload = {
    allotted_units?: unknown;
    purchased_amount?: unknown;
    purchased_price?: unknown;
    allotted_nav_date?: unknown;
};

type PurchaseAllocationUpdates = {
    allottedUnits?: Types.Decimal128;
    purchasedAmount?: Types.Decimal128;
    purchasedPrice?: Types.Decimal128;
    allottedNavDate?: Date;
};

// Parse strings directly as Decimal128 so allocation precision is not rounded through Number.
function parseAllocationDecimal(value: unknown): Types.Decimal128 | null {
    if (typeof value !== "string" && typeof value !== "number") return null;
    const decimal = String(value).trim();
    if (!/^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(decimal)) return null;
    try {
        return Types.Decimal128.fromString(decimal);
    } catch {
        return null;
    }
}

export function purchaseAllocationUpdates(purchase: PurchaseAllocationPayload): {
    updates: PurchaseAllocationUpdates;
    invalidFields: (keyof PurchaseAllocationPayload)[];
} {
    const updates: PurchaseAllocationUpdates = {};
    const invalidFields: (keyof PurchaseAllocationPayload)[] = [];
    const decimalFields = [
        ["allotted_units", "allottedUnits"],
        ["purchased_amount", "purchasedAmount"],
        ["purchased_price", "purchasedPrice"],
    ] as const;

    for (const [source, target] of decimalFields) {
        const value = purchase[source];
        if (value == null) continue;
        const decimal = parseAllocationDecimal(value);
        if (decimal) updates[target] = decimal;
        else invalidFields.push(source);
    }

    if (purchase.allotted_nav_date != null) {
        const date = parseScheduledOn(purchase.allotted_nav_date);
        if (date) updates.allottedNavDate = date;
        else invalidFields.push("allotted_nav_date");
    }

    return { updates, invalidFields };
}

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
