import { MANDATE_STATUS } from '../enums/transaction';
import type { PurchaseType, SipFrequency } from '../enums/funds';
import { getFundByISIN } from '../models/mutualfundsmaster';
import { getMandateById } from '../models/transactionmasters/mandatemaster';
import { AppError } from '../utils/error-handler';

export async function validateInvestmentAmount(isin: string, amount: number, kind: PurchaseType, frequency?: SipFrequency) {
    if (!Number.isFinite(amount) || amount <= 0 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.00001) {
        throw new AppError('Investment amount must be positive with at most two decimal places', 400);
    }
    const fund = await getFundByISIN(isin);
    if (!fund || !fund.isActive) throw new AppError('Fund is unavailable', 400);
    const threshold = fund.thresholds?.find(t => t.type === kind && (!frequency || t.frequency === frequency));
    if (threshold) {
        const min = Number(threshold.amountMin || 0);
        const max = Number(threshold.amountMax || 0);
        const increment = Math.round(Number(threshold.amountMultiples || 0) * 100);
        if (amount < min || (max > 0 && amount > max) || (increment > 0 && Math.round(amount * 100) % increment !== 0)) {
            throw new AppError(`Amount is not valid for ${fund.fundName}`, 400);
        }
    }
    return fund;
}

export async function validateSIPMandate(mandateId: string, executionInvestorId: string, amount: number) {
    const mandate = await getMandateById(mandateId);
    if (!mandate?.mandateOldReferenceId || String(mandate.investorId) !== executionInvestorId) throw new AppError('Mandate does not belong to this investor', 403);
    if (mandate.status !== MANDATE_STATUS.ACTIVE) throw new AppError('Approve your AutoPay before creating this SIP', 409);
    if (amount > Number(mandate.maxAmount) || (mandate.endDate && mandate.endDate < new Date())) throw new AppError('Mandate limit or validity does not cover this SIP', 400);
    return mandate;
}
