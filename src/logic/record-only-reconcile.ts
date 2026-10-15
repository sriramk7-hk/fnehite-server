import constants from "../constants";
import { ORDER_STATUS, ORDER_TYPE, TRANSACTION_STATUS } from "../enums/transaction";
import { getProfileById, updateProfileById } from "../models/investormasters/investorprofilemaster";
import OrderModel from "../models/transactionmasters/ordermaster";
import { getTransactionsByInvestorId } from "../models/transactionmasters/transactionmaster";
import DB from "../utils/db";
import { SyncSchemeWiseReturns } from "../utils/investment/reports";
import { logger } from "../utils/logger";
import { getMFOrder } from "../utils/purchases/mfpurchases";
import { calibrateSIP } from "../utils/util";
import { resolveExecutionInvestor } from "./execution-investor";
import { applyPurchaseSnapshot } from './purchase-effects';

// FP-side purchase states we've observed: under_review, pending, confirmed, submitted, successful, failed, cancelled, reversed.
const mapFpStateToTxStatus = (fpState?: string): string => {
    switch (fpState) {
        case ORDER_STATUS.SUCCESSFUL: return TRANSACTION_STATUS.SUCCESS;
        case ORDER_STATUS.FAILED: return TRANSACTION_STATUS.FAILED;
        case ORDER_STATUS.CANCELLED: return TRANSACTION_STATUS.CANCELLED;
        default: return TRANSACTION_STATUS.PENDING;
    }
};

const num = (v: any): number => {
    if (v && typeof v === 'object' && typeof (v as any).toString === 'function') v = (v as any).toString();
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? n : 0;
};

/**
 * Pulls the latest state from FP for every lumpsum / SIP transaction belonging to
 * a record-only minor, updates local Transactions with units/nav/folio/status, syncs
 * SIP plans, and applies replay-safe purchase effects to Holdings.
 *
 * All calls are best-effort — individual failures are logged and skipped so one bad
 * transaction doesn't block the rest. Safe to call repeatedly.
 */
export async function reconcileRecordOnlyMinor(minorInvestorId: string): Promise<void> {
    const minor = await getProfileById(minorInvestorId);
    if (!minor || minor.recordOnly !== true || !minor.guardianInvestorProfileId) return;

    const { executionInvestorId: guardianInvestorId } = await resolveExecutionInvestor(minorInvestorId);

    // 1. Refresh guardian's scheme-wise NAV report so computeRecordOnlyKPIs sees fresh NAVs.
    try {
        await SyncSchemeWiseReturns(guardianInvestorId);
    } catch (err) {
        logger.error(`reconcile: SyncSchemeWiseReturns failed for guardian ${guardianInvestorId}`, err);
    }

    // 2. For each SIP plan the minor owns, run the existing calibrateSIP — it pulls FP
    //    child purchases and creates/updates local Orders + Transactions under the minor's
    //    investorId (which is parentOrder.investorId).
    try {
        const sipParentOrders = await OrderModel.find({
            investorId: DB.getObjectId(minorInvestorId),
            orderType: ORDER_TYPE.SIP,
            mfPurchasePlanReferenceId: { $ne: null },
        }).lean();
        for (const parent of sipParentOrders) {
            if (!parent.mfPurchasePlanReferenceId) continue;
            try {
                await calibrateSIP(parent.mfPurchasePlanReferenceId);
            } catch (err) {
                logger.error(`reconcile: calibrateSIP failed for plan ${parent.mfPurchasePlanReferenceId}`, err);
            }
        }
    } catch (err) {
        logger.error(`reconcile: SIP parent order lookup failed for ${minorInvestorId}`, err);
    }

    // 3. Sync each lumpsum + SIP-child Transaction against FP so units/nav/folio are populated.
    const transactions = await getTransactionsByInvestorId(minorInvestorId);
    for (const tx of transactions) {
        const refId = tx.mfPurchaseReferenceId;
        if (!refId) continue;
        // Skip permanently settled ones once units/status look final.
        const alreadyFinal = tx.status === TRANSACTION_STATUS.FAILED || tx.status === TRANSACTION_STATUS.CANCELLED;
        const needsUnits = num(tx.units) === 0;
        const needsFinalStatus = tx.status !== TRANSACTION_STATUS.SUCCESS;
        if (alreadyFinal || (!needsUnits && !needsFinalStatus)) continue;

        try {
            const fp: any = await getMFOrder(refId);
            await applyPurchaseSnapshot(fp);
        } catch (err) {
            logger.error(`reconcile: getMFOrder failed for ${refId}`, err);
        }
    }

    await updateProfileById(minorInvestorId, { lastReconciledAt: new Date() });
}

/**
 * Fire-and-forget: kicks off reconcileRecordOnlyMinor in the background, bypassing the
 * cooldown, and never throws. Safe to call from any write path (purchase, SIP, redemption,
 * webhook). No-op for non-record-only investors because reconcileRecordOnlyMinor early-returns.
 */
export function scheduleReconcileRecordOnly(investorId: string | undefined | null): void {
    if (!investorId) return;
    const id = String(investorId);
    setImmediate(() => {
        reconcileRecordOnlyMinor(id).catch((err) =>
            logger.error(`scheduleReconcileRecordOnly failed for ${id}`, err)
        );
    });
}

/**
 * Cooldown-gated wrapper. Returns { ran: true } when it ran a reconciliation this call.
 * Never throws — caller can safely `await Promise.allSettled(...)` a batch of these.
 */
export async function maybeReconcileRecordOnlyMinor(minorInvestorId: string): Promise<{ ran: boolean }> {
    try {
        const profile = await getProfileById(minorInvestorId);
        if (!profile || profile.recordOnly !== true) return { ran: false };

        const cooldown = constants.RECORD_ONLY_MINOR.RECONCILE_COOLDOWN_MS;
        const last = profile.lastReconciledAt ? new Date(profile.lastReconciledAt).getTime() : 0;
        if (Date.now() - last < cooldown) return { ran: false };

        await reconcileRecordOnlyMinor(minorInvestorId);
        return { ran: true };
    } catch (err) {
        logger.error(`maybeReconcileRecordOnlyMinor failed for ${minorInvestorId}`, err);
        return { ran: false };
    }
}
