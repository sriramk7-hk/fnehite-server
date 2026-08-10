import xirr from "xirr";
import { logger } from "../utils/logger";
import { resolveExecutionInvestor } from "./execution-investor";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { getSchemeWiseReportsByMFInvestmentAccountIds } from "../models/investormasters/report";
import { getHoldingsByInvestorId } from "../models/investormasters/holdingsmaster";
import { getTransactionsByInvestorId } from "../models/transactionmasters/transactionmaster";
import { TRANSACTION_STATUS, TRANSACTION_TYPE } from "../enums/transaction";

const num = (v: any): number => {
    if (v && typeof v === 'object' && typeof (v as any).toString === 'function') {
        // Handles Mongoose Decimal128
        v = (v as any).toString();
    }
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? n : 0;
};

export type RecordOnlySchemeKPI = {
    isin: string;
    schemeName: string;
    units: number;
    nav: number;
    investedAmount: number;
    currentValue: number;
    unrealizedGain: number;
    absoluteReturn: number;
    xirr: number;
};

export type RecordOnlyKPIResult = {
    schemes: RecordOnlySchemeKPI[];
    aggregate: {
        investedAmount: number;
        currentValue: number;
        unrealizedGain: number;
        absoluteReturn: number;
        xirr: number;
    };
};

const EMPTY_KPIS: RecordOnlyKPIResult = {
    schemes: [],
    aggregate: { investedAmount: 0, currentValue: 0, unrealizedGain: 0, absoluteReturn: 0, xirr: 0 },
};

/**
 * Compute portfolio KPIs (invested / currentValue / gain / xirr) for a record-only minor
 * from local Holdings + Transactions, using the guardian's scheme-wise NAV report as
 * the current-price source. Called by TransformUsersToInvestorProfiles and TransformRawHoldings.
 */
export async function computeRecordOnlyKPIs(minorInvestorId: string): Promise<RecordOnlyKPIResult> {
    try {
        const { executionInvestorId } = await resolveExecutionInvestor(minorInvestorId);
        if (executionInvestorId === minorInvestorId) return EMPTY_KPIS; // not record-only

        const guardianInvestmentAccount = await getInvestmentAccountByInvestorProfile(executionInvestorId);
        if (!guardianInvestmentAccount?._id) return EMPTY_KPIS;

        const reports = await getSchemeWiseReportsByMFInvestmentAccountIds([String(guardianInvestmentAccount._id)]);
        const navByIsin = new Map<string, { nav: number; schemeName: string }>();
        for (const rep of reports || []) {
            for (const scheme of rep.schemeWiseReturns || []) {
                if (scheme.isin) navByIsin.set(scheme.isin, { nav: num(scheme.nav), schemeName: scheme.schemeName || '' });
            }
        }

        const [holdings, transactions] = await Promise.all([
            getHoldingsByInvestorId(minorInvestorId),
            getTransactionsByInvestorId(minorInvestorId),
        ]);

        // Sum settled units per fundId (BUY − SELL)
        const unitsByFundId = new Map<string, number>();
        const cashFlowsByFundId = new Map<string, Array<{ amount: number; when: Date }>>();

        for (const tx of transactions || []) {
            if (tx.status !== TRANSACTION_STATUS.SUCCESS) continue;
            const fundId = String((tx.fundId as any)?._id || tx.fundId);
            if (!fundId) continue;

            const units = num(tx.units);
            const amount = num(tx.amount);
            const when = tx.placedAt || (tx as any).createdAt || new Date();

            const isBuy = tx.transactionType === TRANSACTION_TYPE.BUY;
            unitsByFundId.set(fundId, (unitsByFundId.get(fundId) ?? 0) + (isBuy ? units : -units));

            if (!cashFlowsByFundId.has(fundId)) cashFlowsByFundId.set(fundId, []);
            cashFlowsByFundId.get(fundId)!.push({
                amount: isBuy ? -Math.abs(amount) : Math.abs(amount),
                when: when instanceof Date ? when : new Date(when),
            });
        }

        const schemes: RecordOnlySchemeKPI[] = (holdings || []).map((h: any) => {
            const fund = h.fundId;
            const fundIdStr = String(fund?._id || h.fundId);
            const isin = fund?.isin || '';
            const schemeName = fund?.schemeName || '';

            const navInfo = navByIsin.get(isin);
            const nav = navInfo?.nav ?? 0;
            const units = unitsByFundId.get(fundIdStr) ?? 0;
            const investedAmount = num(h.investedAmount);
            const currentValue = units > 0 && nav > 0 ? units * nav : 0;
            const unrealizedGain = currentValue - investedAmount;
            const absoluteReturn = investedAmount > 0 ? (unrealizedGain / investedAmount) * 100 : 0;

            let fundXirr = 0;
            const flows = cashFlowsByFundId.get(fundIdStr) || [];
            if (flows.length > 0 && currentValue > 0) {
                try {
                    fundXirr = xirr([...flows, { amount: currentValue, when: new Date() }]);
                } catch {
                    fundXirr = 0;
                }
            }

            return {
                isin,
                schemeName: schemeName || navInfo?.schemeName || '',
                units,
                nav,
                investedAmount,
                currentValue,
                unrealizedGain,
                absoluteReturn,
                xirr: fundXirr,
            };
        });

        const investedTotal = schemes.reduce((a, s) => a + s.investedAmount, 0);
        const currentTotal = schemes.reduce((a, s) => a + s.currentValue, 0);
        const gainTotal = currentTotal - investedTotal;
        const absoluteReturn = investedTotal > 0 ? (gainTotal / investedTotal) * 100 : 0;
        const xirrWeighted = currentTotal > 0
            ? schemes.reduce((a, s) => a + s.xirr * s.currentValue, 0) / currentTotal
            : 0;

        return {
            schemes,
            aggregate: {
                investedAmount: investedTotal,
                currentValue: currentTotal,
                unrealizedGain: gainTotal,
                absoluteReturn,
                xirr: xirrWeighted,
            },
        };
    } catch (error) {
        logger.error(`computeRecordOnlyKPIs failed for ${minorInvestorId}`, error);
        return EMPTY_KPIS;
    }
}
