import constants from "../constants";
import { logger } from "../utils/logger";
import { resolveExecutionInvestor } from "./execution-investor";
import { getProfileById, updateProfileById } from "../models/investormasters/investorprofilemaster";
import TransactionModel, { getTransactionsByInvestorId, updateTransactionById } from "../models/transactionmasters/transactionmaster";
import OrderModel from "../models/transactionmasters/ordermaster";
import HoldingsMasterModal from "../models/investormasters/holdingsmaster";
import DB from "../utils/db";
import { SyncSchemeWiseReturns } from "../utils/investment/reports";
import { getMFOrder } from "../utils/purchases/mfpurchases";
import { calibrateSIP } from "../utils/util";
import { ORDER_STATUS, ORDER_TYPE, TRANSACTION_STATUS, TRANSACTION_TYPE } from "../enums/transaction";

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
 * SIP plans, and rebuilds Holdings from the reconciled Transactions.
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
            const updates: Record<string, any> = {};

            // Never regress local SUCCESS back to PENDING just because FP hasn't allotted yet.
            // Only advance to a "harder" status: FP → FAILED / CANCELLED always applies; FP → SUCCESS
            // only applies when local isn't already SUCCESS.
            const fpStatus = mapFpStateToTxStatus(fp?.state);
            if (fpStatus === TRANSACTION_STATUS.FAILED || fpStatus === TRANSACTION_STATUS.CANCELLED) {
                updates.status = fpStatus;
            } else if (fpStatus === TRANSACTION_STATUS.SUCCESS && tx.status !== TRANSACTION_STATUS.SUCCESS) {
                updates.status = fpStatus;
            }

            if (fp?.allotted_units != null) updates.units = fp.allotted_units;
            if (fp?.purchased_price != null) updates.nav = fp.purchased_price;
            if (fp?.folio_number) updates.folioNumber = fp.folio_number;
            if (fp?.allotted_nav_date) updates.allotmentDate = new Date(fp.allotted_nav_date);
            if (Object.keys(updates).length > 0) {
                await updateTransactionById(String(tx._id), updates);
            }
        } catch (err) {
            logger.error(`reconcile: getMFOrder failed for ${refId}`, err);
        }
    }

    // 4. Canonical Holdings rebuild from Transactions. addToHolding() only increments and
    //    passes units=0 in several code paths — so incremental writes drift. Rebuild the
    //    per-fund totals from the source of truth (Transactions).
    try {
        await rebuildHoldingsFromTransactions(minorInvestorId);
    } catch (err) {
        logger.error(`reconcile: Holdings rebuild failed for ${minorInvestorId}`, err);
    }

    await updateProfileById(minorInvestorId, { lastReconciledAt: new Date() });
}

async function rebuildHoldingsFromTransactions(investorId: string) {
    const investorObjectId = DB.getObjectId(investorId);
    const successful = await TransactionModel.find({
        investorId: investorObjectId,
        status: TRANSACTION_STATUS.SUCCESS,
    }).lean();

    type Agg = { units: number; investedAmount: number; folios: Map<string, number> };
    const perFund = new Map<string, Agg>();
    for (const tx of successful) {
        const fundId = String((tx as any).fundId);
        if (!fundId || fundId === 'undefined' || fundId === 'null') continue;
        const isBuy = (tx as any).transactionType === TRANSACTION_TYPE.BUY;
        const sign = isBuy ? 1 : -1;
        const u = num((tx as any).units);
        const a = num((tx as any).amount);
        const bucket = perFund.get(fundId) || { units: 0, investedAmount: 0, folios: new Map() };
        bucket.units += sign * u;
        bucket.investedAmount += sign * a;
        const folio = (tx as any).folioNumber;
        if (folio) bucket.folios.set(folio, (bucket.folios.get(folio) ?? 0) + sign * a);
        perFund.set(fundId, bucket);
    }

    // Upsert per fund; delete net-zero rows.
    const seenFundIds: any[] = [];
    for (const [fundId, agg] of perFund.entries()) {
        const fundObjectId = DB.getObjectId(fundId);
        seenFundIds.push(fundObjectId);
        const folios = Array.from(agg.folios.entries()).map(([folioNumber, amount]) => ({ folioNumber, amount }));
        if (agg.units <= 0 && agg.investedAmount <= 0) {
            await HoldingsMasterModal.deleteOne({ investorId: investorObjectId, fundId: fundObjectId });
            continue;
        }
        await HoldingsMasterModal.updateOne(
            { investorId: investorObjectId, fundId: fundObjectId },
            {
                $set: {
                    investorId: investorObjectId,
                    fundId: fundObjectId,
                    totalUnits: agg.units,
                    investedAmount: agg.investedAmount,
                    folios,
                    lastUpdatedDate: new Date(),
                },
            },
            { upsert: true },
        );
    }

    // Prune Holdings for funds the minor no longer has any successful transactions for —
    // but ONLY when we actually have some successful transactions to compare against.
    // Otherwise, this is a transient state (all txs still pending) and existing Holdings
    // (added by webhooks) must be preserved.
    if (seenFundIds.length > 0) {
        await HoldingsMasterModal.deleteMany({
            investorId: investorObjectId,
            fundId: { $nin: seenFundIds },
        });
    }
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
