import { ORDER_STATUS, PAYMENT_STATUS, TRANSACTION_STATUS } from "../enums/transaction";
import { parseScheduledOn, scheduledOnDate } from "./purchase-allocation";

// Pure decision function; the CLI supplies fresh provider evidence and applies
// the resulting order/transaction writes together with optimistic version checks.
export function planAllocationRepair(order: any, tx: any, payment: any, remote: any, hasSuccessEvent: boolean) {
    const skip = (reason: string) => ({ reason, orderUpdates: {} as Record<string, any>, transactionUpdates: {} as Record<string, any> });
    if (!remote || remote.id !== tx.mfPurchaseReferenceId) return skip("provider_reference_mismatch");
    if (remote.state !== ORDER_STATUS.SUBMITTED) return skip("provider_not_submitted");
    if (![ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.SUBMITTED].includes(order.status)) return skip("local_state_not_eligible");
    if (payment?.status !== PAYMENT_STATUS.SUCCESS) return skip("payment_not_successful");
    if (hasSuccessEvent || Number(tx.units || 0) > 0 || Number(remote.allotted_units || 0) > 0 ||
        tx.allotmentDate || remote.succeeded_at || remote.allotted_nav_date ||
        Number(tx.nav || 0) > 0 ||
        ![TRANSACTION_STATUS.SUCCESS, TRANSACTION_STATUS.PENDING].includes(tx.status)) {
        return skip("conflicting_allocation_evidence");
    }
    const orderUpdates: Record<string, any> = {};
    const transactionUpdates: Record<string, any> = {};
    if (order.status === ORDER_STATUS.SUCCESSFUL) orderUpdates.status = ORDER_STATUS.SUBMITTED;
    if (tx.status === TRANSACTION_STATUS.SUCCESS) transactionUpdates.status = TRANSACTION_STATUS.PENDING;
    const date = parseScheduledOn(remote.scheduled_on);
    if (date && scheduledOnDate(order.scheduledOn) !== remote.scheduled_on) orderUpdates.scheduledOn = date;
    return {
        reason: Object.keys(orderUpdates).length || Object.keys(transactionUpdates).length ? "eligible" : "already_correct",
        orderUpdates, transactionUpdates,
    };
}
