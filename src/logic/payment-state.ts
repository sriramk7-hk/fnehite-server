import { COLLECTION_OUTCOME, PURCHASE_OUTCOME, ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS, TRANSACTION_PLAN_STATUS, PAYMENT_ITEM_STATUS } from '../enums/transaction';
import type { CollectionOutcome, PurchaseOutcome, PaymentItemStatus, TransactionPlanStatus } from '../enums/transaction';

/** Provider strings are normalized at this boundary; unknown values stay unresolved. */
export function collectionOutcome(status?: string | null, method?: string | null): CollectionOutcome {
    switch (status?.toLowerCase()) {
        case PAYMENT_STATUS.SUCCESS: case PAYMENT_STATUS.APPROVED: return COLLECTION_OUTCOME.RECEIVED;
        case PAYMENT_STATUS.INITIATED:
            return method === PAYMENT_METHODS.UPI || method === PAYMENT_METHODS.NETBANKING
                ? COLLECTION_OUTCOME.RECEIVED : COLLECTION_OUTCOME.PENDING;
        case PAYMENT_STATUS.PENDING: case PAYMENT_STATUS.SUBMITTED: return COLLECTION_OUTCOME.PENDING;
        case PAYMENT_STATUS.FAILED: case PAYMENT_STATUS.REJECTED: return COLLECTION_OUTCOME.FAILED;
        case PAYMENT_STATUS.CREATING: case PAYMENT_STATUS.UNKNOWN: return COLLECTION_OUTCOME.UNRESOLVED;
        case undefined: case null: return COLLECTION_OUTCOME.NOT_STARTED;
        default: return COLLECTION_OUTCOME.UNRESOLVED;
    }
}

export function purchaseOutcome(states: readonly PaymentItemStatus[]): PurchaseOutcome {
    if (!states.length) return PURCHASE_OUTCOME.UNRESOLVED;
    if (states.every(state => state === ORDER_STATUS.SUCCESSFUL)) return PURCHASE_OUTCOME.COMPLETED;
    const failed = states.filter(state => [ORDER_STATUS.FAILED, ORDER_STATUS.CANCELLED, ORDER_STATUS.REVERSED].some(value => value === state)).length;
    if (failed === states.length) return PURCHASE_OUTCOME.FAILED;
    if (failed) return PURCHASE_OUTCOME.PARTIAL;
    return PURCHASE_OUTCOME.PROCESSING;
}

/** SIP setup completes on activation; installments retain their own purchase outcomes. */
export function planOutcome(states: readonly (TransactionPlanStatus | typeof PAYMENT_ITEM_STATUS.UNKNOWN)[]): PurchaseOutcome {
    return purchaseOutcome(states.map(state => {
        if (state === TRANSACTION_PLAN_STATUS.ACTIVE || state === TRANSACTION_PLAN_STATUS.COMPLETED) return ORDER_STATUS.SUCCESSFUL;
        if (state === TRANSACTION_PLAN_STATUS.FAILED) return ORDER_STATUS.FAILED;
        if (state === TRANSACTION_PLAN_STATUS.CANCELLED) return ORDER_STATUS.CANCELLED;
        return ORDER_STATUS.PENDING;
    }));
}

export function allocatePaise(amount: number, weights: number[]): number[] {
    const total = Math.round(amount * 100);
    if (!Number.isFinite(amount) || total <= 0 || Math.abs(amount * 100 - total) > 0.00001 ||
        !weights.length || weights.some(w => !Number.isFinite(w) || w <= 0) ||
        Math.abs(weights.reduce((a, b) => a + b, 0) - 100) > 0.00001) {
        throw new Error('Invalid amount or portfolio allocation');
    }
    const raw = weights.map(w => total * w / 100);
    const allocated = raw.map(Math.floor);
    const remainder = total - allocated.reduce((a, b) => a + b, 0);
    const ranked = raw.map((v, i) => ({ i, fraction: v - allocated[i]! }))
        .sort((a, b) => b.fraction - a.fraction || a.i - b.i);
    for (let i = 0; i < remainder; i++) allocated[ranked[i]!.i]!++;
    if (allocated.some(v => v <= 0)) throw new Error('Allocation is too small');
    return allocated.map(v => v / 100);
}
