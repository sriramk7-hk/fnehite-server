import HttpStatus from 'http-status';
import { TRANSACTION_TYPE } from '../enums/funds';
import { AppError } from '../utils/error-handler';

type FundThreshold = {
    type?: string | null | undefined;
    frequency?: string | null | undefined;
    amountMin?: unknown;
    amountMax?: unknown;
};

type InvestmentFund = {
    isin?: string | null | undefined;
    schemeName?: string | null | undefined;
    thresholds?: FundThreshold[] | null | undefined;
};

/** Handles numbers, stored decimal strings and MongoDB Decimal128 values. */
export function normalizeFundAmount(value: unknown): number | null {
    if (value == null || typeof value === 'boolean') return null;
    const text = String(value).trim();
    if (!text) return null;
    const amount = Number(text);
    return Number.isFinite(amount) ? amount : null;
}

export function assertInvestmentAmount(
    fund: InvestmentFund | null | undefined,
    amount: unknown,
    type: typeof TRANSACTION_TYPE.LUMPSUM | typeof TRANSACTION_TYPE.SIP,
    frequency?: string,
): asserts fund is InvestmentFund {
    if (!fund) throw new AppError('Fund not found', HttpStatus.BAD_REQUEST);
    const name = fund.schemeName || fund.isin || 'this fund';
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
        throw new AppError(`${name}: enter a valid investment amount greater than zero`, HttpStatus.BAD_REQUEST);
    }

    const threshold = fund.thresholds?.find((entry) =>
        entry.type === type && (type !== TRANSACTION_TYPE.SIP || entry.frequency === frequency)
    );
    const min = normalizeFundAmount(threshold?.amountMin);
    const max = normalizeFundAmount(threshold?.amountMax);
    if (min === null || max === null || min < 0 || max <= 0 || min > max) {
        throw new AppError(`Investment limits are unavailable for ${name}. Please try again later.`, HttpStatus.BAD_REQUEST);
    }
    if (amount < min) {
        throw new AppError(`${name}: minimum investment amount is ₹${min.toLocaleString('en-IN')}`, HttpStatus.BAD_REQUEST);
    }
    if (amount > max) {
        throw new AppError(`${name}: maximum investment amount is ₹${max.toLocaleString('en-IN')}`, HttpStatus.BAD_REQUEST);
    }
}
