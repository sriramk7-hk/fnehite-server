import { CHECKOUT_ITEM_ERROR, CHECKOUT_GROUP_KIND, PAYMENT_OPERATION_STATE, type CheckoutGroupKind } from '../enums/transaction';

import CheckoutGroup from '../models/checkout-group';
import { getInvestmentAccountByInvestorProfile } from '../models/investormasters/investmentaccountmaster';
import { getFundByISIN } from '../models/mutualfundsmaster';
import PaymentOperation from '../models/payment-operation';
import { FintechPrimitivesServiceClient } from '../utils/axios';
import { logger } from '../utils/logger';
import { persistCheckoutItems } from './batch-checkout';
import { resolveExecutionInvestor } from './execution-investor';
import { FinalizeLocalOrderRecords } from './mutualfunds';
import { FinalizeLocalSIPRecords } from './purchase-plan';

/** Reattach provider-created objects; this path never submits another investment. */
export async function recoverProviderOrder(remote: any, kind: CheckoutGroupKind) {
    const reference = String(remote.source_ref_id || '');
    if (!reference) return;
    const separator = reference.lastIndexOf(':');
    if (separator > 0) {
        const group = await CheckoutGroup.findById(reference.slice(0, separator));
        const index = Number(reference.slice(separator + 1));
        if (!group || !Number.isInteger(index) || !group.items[index]) return;
        const item = group.items[index];
        if (item.isin !== remote.scheme || Number(item.amount) !== Number(remote.amount)) throw new Error('Recovered constituent does not match checkout');
        // Field-level write prevents simultaneous constituent webhooks overwriting each other.
        await CheckoutGroup.updateOne({ _id: group._id }, { $set: { [`items.${index}.remote`]: remote, [`items.${index}.errors`]: null } });
        await persistCheckoutItems(await CheckoutGroup.findById(group._id));
        return;
    }
    const operation = await PaymentOperation.findOne({ sourceReference: reference });
    if (!operation?.requestBody) return;
    const request = operation.requestBody;
    if (request.isin !== remote.scheme || Number(request.amount) !== Number(remote.amount)) throw new Error('Recovered investment does not match request');
    const { recordedInvestorId, executionInvestorId } = await resolveExecutionInvestor(request.investorId);
    const account = await getInvestmentAccountByInvestorProfile(executionInvestorId);
    if (account?.investaccountMasterId !== remote.mf_investment_account) throw new Error('Recovered account mismatch');
    const fund = await getFundByISIN(request.isin);
    const metadata = {
        investorInternalId: recordedInvestorId, executedByInvestorId: executionInvestorId,
        executionInvestorInternalId: executionInvestorId, fundInternalId: fund?._id, goalId: request.goalId,
        mandateId: request.mandateId, frequency: request.frequency, totalInstallments: request.totalInstallments,
        installmentDay: request.installmentDay
    };
    const result = kind === CHECKOUT_GROUP_KIND.SIP ? await FinalizeLocalSIPRecords(remote, metadata) : await FinalizeLocalOrderRecords(remote, metadata);
    await PaymentOperation.updateOne({ _id: operation._id }, {
        $set: {
            state: PAYMENT_OPERATION_STATE.COMPLETE, statusCode: 201,
            result: { status: 'success', ...result }
        }
    });
}

export async function recoverUncertainInvestments() {
    const operations = await PaymentOperation.find({
        state: { $ne: PAYMENT_OPERATION_STATE.COMPLETE },
        route: { $in: ['/purchase/lumpsum', '/purchase/sip', '/batch/purchase/lumpsum', '/batch/purchase/sip', '/cart/checkout/lumpsum', '/cart/checkout/sip'] },
        createdAt: { $lt: new Date(Date.now() - 60000) },
    }).sort({ updatedAt: 1 }).limit(10);
    for (const operation of operations) {
        if (!operation.requestBody?.investorId) continue;
        try {
            const { executionInvestorId } = await resolveExecutionInvestor(operation.requestBody.investorId);
            const account = await getInvestmentAccountByInvestorProfile(executionInvestorId);
            const kind = operation.route?.endsWith('/sip') ? CHECKOUT_GROUP_KIND.SIP : CHECKOUT_GROUP_KIND.LUMPSUM;
            const { data } = await FintechPrimitivesServiceClient.get(kind === CHECKOUT_GROUP_KIND.SIP ? '/v2/mf_purchase_plans' : '/v2/mf_purchases', {
                params: { mf_investment_account: account?.investaccountMasterId },
            });
            const group = await CheckoutGroup.findOne({ operationId: operation._id });
            for (const remote of Array.isArray(data) ? data : data.data || []) {
                if (remote.source_ref_id === operation.sourceReference || (group && String(remote.source_ref_id).startsWith(`${group._id}:`))) {
                    await recoverProviderOrder(remote, kind);
                }
            }
        } catch { logger.warn('Investment recovery will retry', { operationId: operation._id }); }
        await PaymentOperation.updateOne({ _id: operation._id }, { $set: { updatedAt: new Date() } });
    }
}
