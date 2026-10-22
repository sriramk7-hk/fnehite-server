import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getMandateById } from "../models/transactionmasters/mandatemaster";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { PAYMENT_METHODS } from "../enums/transaction";
import { SIP_FREQUENCY, TRANSACTION_TYPE } from "../enums/funds";
import { assertInvestmentAmount } from './investment-amount';
import { createPurchasePlanSIP, createBatchPurchasePlanSIP } from "../utils/purchases/mfpurchases";
import { ORDER_TYPE } from "../enums/transaction";
import { createOrder } from "../models/transactionmasters/ordermaster";
import { logger } from "../utils/logger";
import { getIndividualFunds } from "../models/mutualfundsmaster";
import DB from "../utils/db";
import { resolveExecutionInvestor } from "./execution-investor";

export const InitiateSIPPurchase = async (data: {
    investorId: string;
    isin: string;
    amount: number;
    mandateId: string;
    frequency: string;
    totalInstallments: number;
    ipAddress?: string;
    installmentDay?: number;
}) => {
    const { investorId, isin, amount, mandateId, frequency, totalInstallments, ipAddress, installmentDay } = data;
    const fund = await getFundByISIN(isin);
    assertInvestmentAmount(fund, amount, TRANSACTION_TYPE.SIP, frequency);

    // Resolve execution vs. recorded investor for record-only minors.
    const { recordedInvestorId, executionInvestorId } = await resolveExecutionInvestor(investorId);

    const mandate = await getMandateById(mandateId);
    const investmentAccount = await getInvestmentAccountByInvestorProfile(executionInvestorId);

    if (!investmentAccount?.investaccountMasterId) throw new Error('INVESTMENT_ACCOUNT_REQUIRED');

    const payload = {
        mf_investment_account: investmentAccount.investaccountMasterId,
        scheme: fund.isin,
        amount: amount,
        frequency,
        systematic: true,
        number_of_installments: totalInstallments,
        installment_day: frequency === SIP_FREQUENCY.DAILY ? null : (installmentDay ?? 1),
        auto_generate_installments: true,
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
            sipDetails: {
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

        const newOrder = await createOrder(orderObj);
        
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

export const ProcessBatchSIPOrder = async (orders: any, { mandateId, investorId, ip_address, goalId }: any) => {

    const { recordedInvestorId, executionInvestorId } = await resolveExecutionInvestor(investorId);
    const mandate = await getMandateById(mandateId);

    let funds = await getIndividualFunds()
    for (const order of orders) {
        assertInvestmentAmount(funds.find((fund) => fund.isin === order.isin), order.amount, TRANSACTION_TYPE.SIP, order.frequency);
    }
    let fundMap = new Map()
    funds.map((val) => fundMap.set(val.isin, val._id.toString()))

    let investmentAccount = await getInvestmentAccountByInvestorProfile(executionInvestorId);

    let mfSIPOrders = [] as any


    orders.map((val: any) => {

        mfSIPOrders.push({
            mf_investment_account: investmentAccount?.investaccountMasterId,
            scheme: val.isin,
            amount: val.amount,
            frequency: val.frequency,
            systematic: true,
            number_of_installments: val.totalInstallments,
            installment_day: val.frequency === SIP_FREQUENCY.DAILY ? null : (val.installmentDay ?? 1),
            auto_generate_installments: true,
            user_ip: ip_address,
            payment_method: PAYMENT_METHODS.MANDATE.toLowerCase(),
            payment_source: mandate?.mandateOldReferenceId
        })
    })

    let mfSIP = await createBatchPurchasePlanSIP({
        mf_purchase_plans: mfSIPOrders
    })

    if (mfSIP.data && mfSIP.data.length) {
        
        mfSIP.data.map(async (order: any) => {
            let fundId = fundMap.get(order?.scheme)
            await FinalizeLocalSIPRecords(order, {
                fundInternalId: fundId, investorInternalId: recordedInvestorId,
                executionInvestorInternalId: executionInvestorId,
                mandateId, frequency: order?.frequency, totalInstallments: order?.number_of_installments,
                goalId,
            })
        })
    }
}
