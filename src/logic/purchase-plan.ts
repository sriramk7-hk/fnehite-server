import { CHECKOUT_GROUP_KIND, ORDER_TYPE, PAYMENT_METHODS } from '../enums/transaction';
import { PURCHASE_TYPE, SIP_FREQUENCY, type SipFrequency } from "../enums/funds";

import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import OrderModel from '../models/transactionmasters/ordermaster';
import DB from "../utils/db";
import { logger } from "../utils/logger";
import { createPurchasePlanSIP, generateUniqueBundleOrderId } from '../utils/purchases/mfpurchases';
import { executeBatchCheckout } from './batch-checkout';
import { resolveExecutionInvestor } from "./execution-investor";
import { investmentContext } from './investment-context';
import { validateInvestmentAmount, validateSIPMandate } from './investment-validation';

export const InitiateSIPPurchase = async (data: {
    investorId: string;
    isin: string;
    amount: number;
    mandateId: string;
    frequency: SipFrequency;
    totalInstallments: number;
    ipAddress?: string;
    installmentDay?: number;
    startDate?: string;
}) => {
    const { investorId, isin, amount, mandateId, frequency, totalInstallments, ipAddress, installmentDay, startDate } = data;

    // Resolve execution vs. recorded investor for record-only minors.
    const { recordedInvestorId, executionInvestorId } = await resolveExecutionInvestor(investorId);

    const fund = await getFundByISIN(isin);
    const mandate = await validateSIPMandate(mandateId, executionInvestorId, amount);
    const investmentAccount = await getInvestmentAccountByInvestorProfile(executionInvestorId);

    if (!fund) throw new Error('FUND_NOT_FOUND');
    if (!investmentAccount?.investaccountMasterId) throw new Error('INVESTMENT_ACCOUNT_REQUIRED');

    await validateInvestmentAmount(isin, Number(amount), PURCHASE_TYPE.SIP, frequency);
    const payload = {
        source_ref_id: investmentContext.getStore()?.operationId.slice(0, 32),
        mf_investment_account: investmentAccount.investaccountMasterId,
        scheme: fund.isin,
        amount: amount,
        frequency,
        systematic: true,
        number_of_installments: totalInstallments,
        installment_day: frequency === SIP_FREQUENCY.DAILY ? null : (installmentDay ?? 1),
        auto_generate_installments: true,
        requested_activation_date: startDate,
        user_ip: ipAddress,
        payment_method: PAYMENT_METHODS.MANDATE.toLowerCase(),
        payment_source: mandate?.mandateOldReferenceId
    };

    // 2. Call Third Party API
    const apiResponse = await createPurchasePlanSIP(payload);

    // 3. Finalize local DB records
    return {
        apiResponse,
        investorInternalId: recordedInvestorId,
        executionInvestorInternalId: executionInvestorId,
        fundInternalId: fund._id,
        mandateId,
        frequency,
        totalInstallments
    };
};

export const FinalizeLocalSIPRecords = async (apiResponse: any, metadata: any) => {
    const { investorInternalId, executionInvestorInternalId, fundInternalId, mandateId, frequency, totalInstallments, goalId } = metadata;

    try {
        const orderObj: any = {
            investorId: investorInternalId,
            executedByInvestorId: executionInvestorInternalId || investorInternalId,
            orderType: ORDER_TYPE.SIP,
            totalAmount: apiResponse.amount,
            transactionPlanStatus: apiResponse.state, // Map directly from API response
            mfPurchasePlanReferenceId: apiResponse.id,
            uniqueBundleOrderId: metadata.uniqueBundleOrderId,
            bundleId: metadata.bundleId,
            sourceItemId: metadata.sourceItemId,
            sipDetails: {
                autoGenerateInstallments: true,
                installmentDay: apiResponse.installment_day ?? metadata.installmentDay,
                frequency,
                startDate: apiResponse.scheduled_on || new Date(),
                totalInstallments,
                filledInstallments: 0,
                mandateId
            },
            items: [{ fundId: fundInternalId, amount: apiResponse.amount }]
        };
        if (goalId) {
            orderObj.goalId = DB.getObjectId(goalId);
            orderObj.isLinkedToGoal = true;
        }

        const newOrder = await OrderModel.findOneAndUpdate({ mfPurchasePlanReferenceId: apiResponse.id }, { $setOnInsert: orderObj }, { upsert: true, new: true });

        return {
            orderId: newOrder._id,
            externalId: apiResponse.id,
            status: apiResponse.state
        };
    } catch (err) {
        // Since the API succeeded, if DB fails here, we have a sync issue
        logger.error("Data integrity risk: SIP created externally but DB failed", err);
        throw new Error("LOCAL_SAVE_FAILED");
    }
};

export const ProcessBatchSIPOrder = async (orders: any[], { mandateId, investorId, ip_address, goalId }: any) => {
    return executeBatchCheckout({ groupId: generateUniqueBundleOrderId(), investorId, kind: CHECKOUT_GROUP_KIND.SIP, ipAddress: ip_address, goalId,
        items: orders.map((item, i) => ({ ...item, mandateId, sourceItemId: String(i) })) });
};
