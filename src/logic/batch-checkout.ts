import { PURCHASE_TYPE, SIP_FREQUENCY, type SipFrequency } from '../enums/funds';
import { CHECKOUT_ITEM_ERROR, PAYMENT_METHODS, PAYMENT_OPERATION_STATE, CHECKOUT_GROUP_STATE, CHECKOUT_GROUP_KIND, type CheckoutGroupKind } from '../enums/transaction';
import CheckoutGroup from '../models/checkout-group';
import { getInvestmentAccountByInvestorProfile } from '../models/investormasters/investmentaccountmaster';
import PaymentOperation from '../models/payment-operation';
import { AppError } from '../utils/error-handler';
import { createBatchMFOrder, createBatchPurchasePlanSIP } from '../utils/purchases/mfpurchases';
import { resolveExecutionInvestor } from './execution-investor';
import { investmentContext } from './investment-context';
import { validateInvestmentAmount, validateSIPMandate } from './investment-validation';
import { FinalizeLocalOrderRecords } from './mutualfunds';
import { FinalizeLocalSIPRecords } from './purchase-plan';

export type CheckoutItem = {
    sourceItemId: string; isin: string; amount: number; sourceBundleId?: string | undefined;
    mandateId?: string | undefined; frequency?: SipFrequency | undefined; totalInstallments?: number | undefined;
    installmentDay?: number | undefined; startDate?: string | undefined;
};

export async function persistCheckoutItems(group: any) {
    let items = [...group.items];
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (!item.remote?.id || item.orderId) continue;
        try {
            const metadata = {
                investorInternalId: group.investorId, executedByInvestorId: group.executionInvestorId,
                executionInvestorInternalId: group.executionInvestorId, fundInternalId: item.fundId,
                uniqueBundleOrderId: group._id, bundleId: item.sourceBundleId, sourceItemId: item.sourceItemId,
                mandateId: item.mandateId, frequency: item.frequency, totalInstallments: item.totalInstallments,
                installmentDay: item.installmentDay, goalId: group.goalId,
            };
            const saved = group.kind === CHECKOUT_GROUP_KIND.SIP ? await FinalizeLocalSIPRecords(item.remote, metadata)
                : await FinalizeLocalOrderRecords(item.remote, metadata);
            await CheckoutGroup.updateOne({ _id: group._id }, { $set: { [`items.${i}.orderId`]: String(saved.orderId), [`items.${i}.errors`]: null } });
        } catch { await CheckoutGroup.updateOne({ _id: group._id, [`items.${i}.orderId`]: { $exists: false } }, { $set: { [`items.${i}.errors`]: CHECKOUT_ITEM_ERROR.LOCAL_SYNC_PENDING } }); }
    }
    items = (await CheckoutGroup.findById(group._id))!.items;
    const state = items.some(i => (i.remote?.id && !i.orderId) || i.errors === CHECKOUT_ITEM_ERROR.PROVIDER_RESULT_PENDING) ? CHECKOUT_GROUP_STATE.UNCERTAIN : group.acceptedAt ? CHECKOUT_GROUP_STATE.ACCEPTED : CHECKOUT_GROUP_STATE.REVIEW;
    await CheckoutGroup.updateOne({ _id: group._id }, { $set: { state } });
    const result = {
        requiresVerification: state === CHECKOUT_GROUP_STATE.UNCERTAIN,
        uniqueBundleOrderId: String(group._id), successCount: items.filter(i => i.orderId).length,
        failedItems: items.filter(i => !i.orderId).map(i => ({ sourceItemId: i.sourceItemId, isin: i.isin, amount: i.amount, errors: i.errors })),
        items: items.map(i => ({ sourceItemId: i.sourceItemId, isin: i.isin, amount: i.amount, orderId: i.orderId || null, errors: i.errors || null })),
        requiresReview: true,
    };
    if (group.operationId && state !== CHECKOUT_GROUP_STATE.UNCERTAIN) await PaymentOperation.updateOne({ _id: group.operationId }, { $set: { state: PAYMENT_OPERATION_STATE.COMPLETE, statusCode: 201, result: { status: 'success', ...result } } });
    return result;
}

export async function executeBatchCheckout(input: { groupId: string; investorId: string; kind: CheckoutGroupKind; items: CheckoutItem[]; ipAddress?: string | undefined; goalId?: string | undefined }) {
    const { recordedInvestorId, executionInvestorId } = await resolveExecutionInvestor(input.investorId);
    const account = await getInvestmentAccountByInvestorProfile(executionInvestorId);
    if (!account?.investaccountMasterId) throw new AppError('Investment account is required', 400);
    const items = [];
    const payloads = [];
    for (const item of input.items) {
        const fund = await validateInvestmentAmount(item.isin, item.amount, input.kind === CHECKOUT_GROUP_KIND.SIP ? PURCHASE_TYPE.SIP : PURCHASE_TYPE.LUMPSUM, item.frequency);
        const base = { source_ref_id: input.groupId + ":" + items.length, mf_investment_account: account.investaccountMasterId, scheme: item.isin, amount: item.amount, user_ip: input.ipAddress };
        if (input.kind === CHECKOUT_GROUP_KIND.SIP) {
            const mandate = await validateSIPMandate(item.mandateId || '', executionInvestorId, item.amount);
            payloads.push({
                ...base, frequency: item.frequency, systematic: true, number_of_installments: item.totalInstallments,
                installment_day: item.frequency === SIP_FREQUENCY.DAILY ? null : item.installmentDay || 1,
                requested_activation_date: item.startDate, auto_generate_installments: true,
                payment_method: PAYMENT_METHODS.MANDATE.toLowerCase(), payment_source: String(mandate.mandateOldReferenceId)
            });
        } else payloads.push(base);
        items.push({ ...item, fundId: fund._id, errors: CHECKOUT_ITEM_ERROR.PROVIDER_RESULT_PENDING });
    }
    const group = await CheckoutGroup.create({
        _id: input.groupId, investorId: recordedInvestorId,
        executionInvestorId, operationId: investmentContext.getStore()?.operationId, kind: input.kind, items, goalId: input.goalId
    });
    try {
        const response = input.kind === CHECKOUT_GROUP_KIND.SIP ? await createBatchPurchasePlanSIP({ mf_purchase_plans: payloads })
            : await createBatchMFOrder({ mf_purchases: payloads });
        const remote = Array.isArray(response?.data) ? response.data : [];
        group.providerResponse = response;
        group.items = items.map((item, index) => ({
            ...item, remote: remote[index],
            errors: remote[index]?.id ? null : remote[index]?.errors || CHECKOUT_ITEM_ERROR.PROVIDER_RESULT_PENDING
        }));
        group.state = CHECKOUT_GROUP_STATE.REVIEW;
        await group.save();
        return await persistCheckoutItems(group);
    } catch (error) {
        await CheckoutGroup.updateOne({ _id: input.groupId }, { $set: { state: CHECKOUT_GROUP_STATE.UNCERTAIN } });
        throw error;
    }
}
