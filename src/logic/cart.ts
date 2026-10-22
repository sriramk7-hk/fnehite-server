import { customAlphabet } from "nanoid";
import { logger } from "../utils/logger";
import { AppError } from '../utils/error-handler';
import { TRANSACTION_TYPE as FUND_TRANSACTION_TYPE } from '../enums/funds';
import { assertInvestmentAmount } from './investment-amount';
import { CART_ITEM_TYPE } from "../enums/cart";
import { CART_ORDER_ID_PREFIX, CART_ERROR_MESSAGES } from "../constants/cart";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE, PAYMENT_METHODS } from "../enums/transaction";
import { SIP_FREQUENCY } from "../enums/funds";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { getFundByBundleId, getIndividualFunds } from "../models/mutualfundsmaster";
import { getMandateById } from "../models/transactionmasters/mandatemaster";
import { createOrder } from "../models/transactionmasters/ordermaster";
import { createTransaction } from "../models/transactionmasters/transactionmaster";
import { createBatchMFOrder, createBatchPurchasePlanSIP } from "../utils/purchases/mfpurchases";
import { FinalizeLocalOrderRecords } from "./mutualfunds";
import type { CartLumpsumCheckoutInput, CartSIPCheckoutInput, CartLumpsumItem, CartSIPItem } from "../validators/cart";

/**
 * Cart checkout business logic. Two entry points:
 *   - ProcessCartLumpsumCheckout: batches FUND + BUNDLE lumpsum items into
 *     a single FP `POST /v2/mf_purchases/batch` call.
 *   - ProcessCartSIPCheckout: batches per-item-configured SIPs into a single
 *     FP `POST /v2/mf_purchase_plans/batch` call.
 * Both persist local Orders + Transactions grouped under a shared
 * `uniqueBundleOrderId` with the CART_ prefix so downstream code can
 * distinguish cart-created orders from single or bundle-created orders.
 */

// -------------------- ID generator --------------------

const generateUniqueCartOrderId = (): string => {
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const nanoid = customAlphabet(alphabet, 12);
    const parts = nanoid().match(/.{1,4}/g);
    return `${CART_ORDER_ID_PREFIX}${parts?.join('-')}`;
};

// -------------------- Shared bundle expansion --------------------

type ExpandedLumpsumItem = { isin: string; amount: number; sourceBundleId?: string };

type ExpandedSIPItem = {
    isin: string;
    amount: number;
    mandateId: string;
    frequency: string;
    totalInstallments: number;
    sourceBundleId?: string;
};

/**
 * Walks the input `items[]` and, for every BUNDLE item, expands it to N
 * FUND-shaped entries using the same percentage split rule the existing
 * `ProcessBatchLumpsumOrder` uses. Throws if a referenced bundle cannot
 * be found.
 */
const expandLumpsumCartItems = async (items: CartLumpsumItem[]): Promise<ExpandedLumpsumItem[]> => {
    const flat: ExpandedLumpsumItem[] = [];
    for (const item of items) {
        if (item.type === CART_ITEM_TYPE.FUND) {
            flat.push({ isin: item.isin, amount: item.amount });
            continue;
        }
        const bundle = await getFundByBundleId(item.bundleId);
        if (!bundle?.bundleConstituents?.length) {
            throw new Error(CART_ERROR_MESSAGES.BUNDLE_NOT_FOUND);
        }
        const bundleId = String(bundle._id);
        for (const constituent of bundle.bundleConstituents) {
            const isin = (constituent as any)?.fundId?.isin as string | undefined;
            if (!isin) continue;
            flat.push({
                isin,
                amount: item.amount * ((constituent as any).percentage / 100),
                sourceBundleId: bundleId
            });
        }
    }
    return flat;
};

const expandSIPCartItems = async (items: CartSIPItem[]): Promise<ExpandedSIPItem[]> => {
    const flat: ExpandedSIPItem[] = [];
    for (const item of items) {
        const commonSIPFields = {
            mandateId: item.mandateId,
            frequency: item.frequency,
            totalInstallments: item.totalInstallments
        };
        if (item.type === CART_ITEM_TYPE.FUND) {
            flat.push({ isin: item.isin, amount: item.amount, ...commonSIPFields });
            continue;
        }
        const bundle = await getFundByBundleId(item.bundleId);
        if (!bundle?.bundleConstituents?.length) {
            throw new Error(CART_ERROR_MESSAGES.BUNDLE_NOT_FOUND);
        }
        const bundleId = String(bundle._id);
        for (const constituent of bundle.bundleConstituents) {
            const isin = (constituent as any)?.fundId?.isin as string | undefined;
            if (!isin) continue;
            flat.push({
                isin,
                amount: item.amount * ((constituent as any).percentage / 100),
                sourceBundleId: bundleId,
                ...commonSIPFields
            });
        }
    }
    return flat;
};

// -------------------- Response typing --------------------

export type CartCheckoutFailedItem = {
    isin?: string | undefined;
    amount?: number | undefined;
    errors: unknown;
};

export type CartLumpsumCheckoutResult = {
    uniqueBundleOrderId: string;
    successCount: number;
    failedItems: CartCheckoutFailedItem[];
};

export type CartSIPCheckoutResult = {
    uniqueBundleOrderId: string;
    successCount: number;
    failedItems: CartCheckoutFailedItem[];
};

// -------------------- Lumpsum checkout --------------------

export const ProcessCartLumpsumCheckout = async (
    input: CartLumpsumCheckoutInput & { ipAddress?: string }
): Promise<CartLumpsumCheckoutResult> => {
    const { investorId, items, ipAddress } = input;

    const investor = await getProfileById(investorId);
    if (!investor) throw new Error(CART_ERROR_MESSAGES.INVESTOR_NOT_FOUND);

    const investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor._id));
    if (!investmentAccount?.investaccountMasterId) {
        throw new Error(CART_ERROR_MESSAGES.INVESTMENT_ACCOUNT_MISSING);
    }

    const flatItems = await expandLumpsumCartItems(items);
    const uniqueBundleOrderId = generateUniqueCartOrderId();

    const funds = await getIndividualFunds();
    for (const item of flatItems) {
        assertInvestmentAmount(funds.find((fund) => fund.isin === item.isin), item.amount, FUND_TRANSACTION_TYPE.LUMPSUM);
    }
    const fundMap = new Map<string, string>();
    funds.forEach((f: any) => fundMap.set(f.isin, String(f._id)));

    const fpPayload = {
        mf_purchases: flatItems.map((it) => ({
            mf_investment_account: investmentAccount.investaccountMasterId,
            scheme: it.isin,
            amount: it.amount,
            user_ip: ipAddress
        }))
    };

    let fpResponse: any;
    try {
        fpResponse = await createBatchMFOrder(fpPayload);
    } catch (err) {
        logger.error("Cart lumpsum FP batch call failed", err);
        if (err instanceof AppError) throw err;
        throw new Error(CART_ERROR_MESSAGES.FP_BATCH_FAILED);
    }

    const responseItems: any[] = Array.isArray(fpResponse?.data) ? fpResponse.data : [];
    const failedItems: CartCheckoutFailedItem[] = [];
    let successCount = 0;

    for (let i = 0; i < responseItems.length; i++) {
        const fpItem = responseItems[i];
        const local = flatItems[i];

        if (!fpItem?.id) {
            failedItems.push({
                isin: local?.isin,
                amount: local?.amount,
                errors: fpItem?.error?.errors ?? fpItem?.errors ?? fpItem?.error?.message ?? "Unable to create investment"
            });
            continue;
        }

        const fundInternalId = fundMap.get(fpItem.scheme);
        try {
            await FinalizeLocalOrderRecords(fpItem, {
                uniqueBundleOrderId,
                bundleId: local?.sourceBundleId as any,
                fundInternalId,
                investorInternalId: investor._id
            });
            successCount++;
        } catch (err) {
            logger.error("Cart lumpsum local persistence failed for item", { isin: local?.isin, err });
            failedItems.push({
                isin: local?.isin,
                amount: local?.amount,
                errors: "LOCAL_SYNC_FAILED"
            });
        }
    }

    return { uniqueBundleOrderId, successCount, failedItems };
};

// -------------------- SIP checkout --------------------

/**
 * Locally persist a single successful SIP created via the batch API. Mirrors
 * `FinalizeLocalSIPRecords` in `logic/purchase-plan.ts` but also records the
 * shared `uniqueBundleOrderId` and (when applicable) source `bundleId`.
 * Kept private to the cart flow to avoid touching the existing helper.
 */
const _finalizeCartSIPRecord = async (
    apiResponse: any,
    metadata: {
        investorInternalId: any;
        fundInternalId: any;
        mandateId: string;
        frequency: string;
        totalInstallments: number;
        uniqueBundleOrderId: string;
        bundleId?: string | undefined;
    }
) => {
    const orderObj: Record<string, any> = {
        investorId: metadata.investorInternalId,
        orderType: ORDER_TYPE.SIP,
        totalAmount: apiResponse.amount,
        transactionPlanStatus: apiResponse.state,
        mfPurchasePlanReferenceId: apiResponse.id,
        uniqueBundleOrderId: metadata.uniqueBundleOrderId,
        sipDetails: {
            frequency: metadata.frequency,
            startDate: apiResponse.scheduled_on || new Date(),
            totalInstallments: metadata.totalInstallments,
            filledInstallments: 0,
            mandateId: metadata.mandateId
        },
        items: [{ fundId: metadata.fundInternalId, amount: apiResponse.amount }]
    };
    if (metadata.bundleId) {
        orderObj.bundleId = metadata.bundleId;
    }
    return await createOrder(orderObj);
};

export const ProcessCartSIPCheckout = async (
    input: CartSIPCheckoutInput & { ipAddress?: string }
): Promise<CartSIPCheckoutResult> => {
    const { investorId, items, ipAddress } = input;

    const investor = await getProfileById(investorId);
    if (!investor) throw new Error(CART_ERROR_MESSAGES.INVESTOR_NOT_FOUND);

    const investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor._id));
    if (!investmentAccount?.investaccountMasterId) {
        throw new Error(CART_ERROR_MESSAGES.INVESTMENT_ACCOUNT_MISSING);
    }

    const flatItems = await expandSIPCartItems(items);
    const uniqueBundleOrderId = generateUniqueCartOrderId();

    // Resolve each unique mandate once to get its mandateOldReferenceId.
    const uniqueMandateIds = Array.from(new Set(flatItems.map((it) => it.mandateId)));
    const mandateMap = new Map<string, string>();
    for (const mid of uniqueMandateIds) {
        const mandate = await getMandateById(mid);
        if (!mandate?.mandateOldReferenceId) {
            throw new Error(CART_ERROR_MESSAGES.MANDATE_NOT_FOUND);
        }
        mandateMap.set(mid, String(mandate.mandateOldReferenceId));
    }

    const funds = await getIndividualFunds();
    for (const item of flatItems) {
        assertInvestmentAmount(funds.find((fund) => fund.isin === item.isin), item.amount, FUND_TRANSACTION_TYPE.SIP, item.frequency);
    }
    const fundMap = new Map<string, string>();
    funds.forEach((f: any) => fundMap.set(f.isin, String(f._id)));

    const fpPayload = {
        mf_purchase_plans: flatItems.map((it) => ({
            mf_investment_account: investmentAccount.investaccountMasterId,
            scheme: it.isin,
            amount: it.amount,
            frequency: it.frequency,
            systematic: true,
            number_of_installments: it.totalInstallments,
            installment_day: it.frequency === SIP_FREQUENCY.DAILY ? null : 1,
            auto_generate_installments: true,
            user_ip: ipAddress,
            payment_method: PAYMENT_METHODS.MANDATE.toLowerCase(),
            payment_source: mandateMap.get(it.mandateId)
        }))
    };

    let fpResponse: any;
    try {
        fpResponse = await createBatchPurchasePlanSIP(fpPayload);
    } catch (err) {
        logger.error("Cart SIP FP batch call failed", err);
        if (err instanceof AppError) throw err;
        throw new Error(CART_ERROR_MESSAGES.FP_BATCH_FAILED);
    }

    const responseItems: any[] = Array.isArray(fpResponse?.data) ? fpResponse.data : [];
    const failedItems: CartCheckoutFailedItem[] = [];
    let successCount = 0;

    for (let i = 0; i < responseItems.length; i++) {
        const fpItem = responseItems[i];
        const local = flatItems[i];

        if (!fpItem?.id) {
            failedItems.push({
                isin: local?.isin,
                amount: local?.amount,
                errors: fpItem?.error?.errors ?? fpItem?.errors ?? fpItem?.error?.message ?? "Unable to create investment"
            });
            continue;
        }

        const fundInternalId = fundMap.get(fpItem.scheme);
        try {
            await _finalizeCartSIPRecord(fpItem, {
                investorInternalId: investor._id,
                fundInternalId,
                mandateId: local?.mandateId as string,
                frequency: local?.frequency as string,
                totalInstallments: local?.totalInstallments as number,
                uniqueBundleOrderId,
                bundleId: local?.sourceBundleId
            });
            successCount++;
        } catch (err) {
            logger.error("Cart SIP local persistence failed for item", { isin: local?.isin, err });
            failedItems.push({
                isin: local?.isin,
                amount: local?.amount,
                errors: "LOCAL_SYNC_FAILED"
            });
        }
    }

    return { uniqueBundleOrderId, successCount, failedItems };
};

export { generateUniqueCartOrderId };
