import { CHECKOUT_GROUP_KIND, ORDER_STATUS, ORDER_TYPE, TRANSACTION_STATUS, TRANSACTION_TYPE as TRANSACTION_TYPE_1 } from '../enums/transaction';
import OrderModel from '../models/transactionmasters/ordermaster';
import TransactionModel from '../models/transactionmasters/transactionmaster';
import { executeBatchCheckout } from './batch-checkout';
import { investmentContext } from './investment-context';
import { validateInvestmentAmount } from './investment-validation';

import { FUND_SUB_CATEGORIES_NAME } from "../constants/funds";
import { TRANSACTION_TYPE } from "../enums/funds";

import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import DB from "../utils/db";
import { SyncFundSchemeCategoryWiseAumSummary } from "../utils/investment/reports";
import { logger } from "../utils/logger";
import { fetchMultipleMutualFundsData } from "../utils/mutual-funds-analytics";
import { createMFOrder } from "../utils/purchases/mfpurchases";
import { resolveExecutionInvestor } from "./execution-investor";

function getLumpsumObject(thresholds: any[]): any {
	if (!Array.isArray(thresholds)) return null;
	const th = thresholds.find(t => t.type === TRANSACTION_TYPE.LUMPSUM);
	if (!th) return null;
	return {
		amountMin: parseFloat(th.amountMin),
		amountMax: parseFloat(th.amountMax),
		amountMultiples: parseFloat(th.amountMultiples),
		dates: th.dates,
	};
}

function getSipData(thresholds: any[]): any {
	if (!Array.isArray(thresholds)) return null;
	const ths = thresholds.filter(t => t.type === TRANSACTION_TYPE.SIP);
	if (ths.length === 0) return null;
	return ths.map((th) => ({
		frequency: th.frequency,
		amountMin: parseFloat(th.amountMin),
		additionalAmountMin: parseFloat(th.additionalAmountMin),
		amountMax: parseFloat(th.amountMax),
		additionalAmountMax: parseFloat(th.additionalAmountMax),
		amountMultiples: parseFloat(th.amountMultiples),
		additionalAmountMultiples: parseFloat(th.additionalAmountMultiples),
		installmentsMin: parseFloat(th.installmentsMin),
		dates: th.dates,
	}));
}

function getWithdrawalObject(thresholds: any[]): any {
	if (!Array.isArray(thresholds)) return null;
	const th = thresholds.find(t => t.type === TRANSACTION_TYPE.WITHDRAWAL);
	if (!th) return null;
	return {
		amountMin: parseFloat(th.amountMin),
		amountMax: parseFloat(th.amountMax),
		amountMultiples: parseFloat(th.amountMultiples),
		dates: th.dates,
	};
}

const TransformIndividualMutualFundData = async (data: any) => {
	if (!data) return [];

	let amfiIds = data.map((val: any) => val.amfiId)
	let analyticsData = await fetchMultipleMutualFundsData(amfiIds)
	let aumData = await SyncFundSchemeCategoryWiseAumSummary()

	return data.map((fund: any) => {

		let analytics = analyticsData.find((val: any) => val.schemeCode && val.schemeCode === fund.amfiId ? true : false)

		return {
			name: fund.schemeName,
			isin: fund.isin,
			amcLogo: fund.amcId?.image || "",
			lumpsum: getLumpsumObject(fund.thresholds),
			sip: getSipData(fund.thresholds),
			withdrawal: getWithdrawalObject(fund.thresholds),
			analytics: analytics,
			aum: aumData[fund.category]
		}
	});
}

const TransformRawBundledMutualFundsData = (data: any) => {
	if (!Array.isArray(data)) return [];

	type FundSubCategoryKey = keyof typeof FUND_SUB_CATEGORIES_NAME;

	return data.map((bundle: any) => {
		// Group bundleConstituents by subCategory
		const subCategoryMap: Record<string, any> = {};

		(bundle.bundleConstituents || []).forEach((constituent: any) => {
			const fund = constituent.fundId;
			if (!fund) return;
			const subCategory = fund.subCategory || "Other";
			if (!subCategoryMap[subCategory]) {
				subCategoryMap[subCategory] = {
					subCategory: FUND_SUB_CATEGORIES_NAME[subCategory as FundSubCategoryKey] || "Unknown",
					percentage: 0,
					items: []
				};
			}

			// Add fund info to items
			subCategoryMap[subCategory].items.push({
				isin: fund.isin,
				name: fund.schemeName,
				amcLogo: fund.amcId?.image || "",
				percentage: constituent.percentage || 0,
				lumpsum: getLumpsumObject(fund.thresholds),
				sip: getSipData(fund.thresholds),
				withdrawal: getWithdrawalObject(fund.thresholds)
			});
			// Sum percentage for subCategory
			subCategoryMap[subCategory].percentage += constituent.percentage || 0;
		});

		return {
			name: bundle.schemeName,
			id: bundle.bundleId,
			bundle: Object.values(subCategoryMap)
		};
	});
}

export const InitiateMFLumpsumPurchase = async (data: { investorId: string; isin: string; amount: number; ipAddress?: string; }) => {
	const { investorId, isin, amount, ipAddress } = data;

	// Resolve execution vs. recorded investor. For record-only minors, execution goes through the guardian.
	const { recordedInvestorId, executionInvestorId } = await resolveExecutionInvestor(investorId);

	const fund = await getFundByISIN(isin);
	const investmentAccount = await getInvestmentAccountByInvestorProfile(executionInvestorId);

	if (!fund) throw new Error('FUND_NOT_FOUND');
	if (!investmentAccount?.investaccountMasterId) throw new Error('INVESTMENT_ACCOUNT_REQUIRED');

	const payload = {
        source_ref_id: investmentContext.getStore()?.operationId.slice(0, 32),
		mf_investment_account: investmentAccount.investaccountMasterId,
		scheme: fund.isin,
		amount: amount,
		user_ip: ipAddress,
	};

	// 2. Call Third Party API
	// We do this BEFORE creating local records to ensure we only save what actually exists externally
	await validateInvestmentAmount(data.isin, Number(data.amount), 'lumpsum');
	const apiResponse = await createMFOrder(payload);

	// 3. Pass the response and local metadata to the processing function
	return { apiResponse, fundId: fund?._id, recordedInvestorId, executionInvestorId };
};

export const FinalizeLocalOrderRecords = async (apiResponse: any, metadata: { uniqueBundleOrderId?: string, bundleId?: string, investorInternalId: any; fundInternalId: any; goalId?: string; executedByInvestorId?: any; sourceItemId?: string }) => {
	const { investorInternalId, fundInternalId, bundleId, uniqueBundleOrderId, goalId, executedByInvestorId } = metadata;
	const amount = apiResponse.amount;
	if (!apiResponse.id || !fundInternalId) throw new Error("Invalid provider purchase response");

	try {
		// 1. Create local order
		const orderObj = {
			investorId: investorInternalId,
			executedByInvestorId: executedByInvestorId || investorInternalId,
			orderType: ORDER_TYPE.LUMPSUM,
			totalAmount: amount,
			status: apiResponse.state || ORDER_STATUS.UNDER_REVIEW, // Use API state
			items: [{ fundId: fundInternalId, amount: amount }]
		} as any;
		if (uniqueBundleOrderId) orderObj.uniqueBundleOrderId = uniqueBundleOrderId;
		orderObj.sourceItemId = metadata.sourceItemId;
		orderObj.providerPurchaseId = apiResponse.id;
		if (bundleId) {
			orderObj.bundleId = bundleId
			orderObj.uniqueBundleOrderId = uniqueBundleOrderId
		}
		if (goalId) {
			orderObj.goalId = DB.getObjectId(goalId);
			orderObj.isLinkedToGoal = true;
		}

		const newOrder = await OrderModel.findOneAndUpdate({ providerPurchaseId: apiResponse.id }, { $setOnInsert: orderObj }, { upsert: true, new: true });

		// 2. Create local transaction
		const txObj = {
            effectsManaged: true,
			orderId: newOrder._id,
			investorId: investorInternalId,
			executedByInvestorId: executedByInvestorId || investorInternalId,
			fundId: fundInternalId,
			transactionType: TRANSACTION_TYPE_1.BUY,
			amount: amount,
			status: apiResponse.state === ORDER_STATUS.FAILED ? TRANSACTION_STATUS.FAILED : TRANSACTION_STATUS.PENDING,
			mfPurchaseReferenceId: apiResponse.id, // ID from the response
			mfPurchaseOldReferenceId: apiResponse.old_id
		};
		const newTx = await TransactionModel.findOneAndUpdate({ mfPurchaseReferenceId: apiResponse.id }, { $setOnInsert: txObj }, { upsert: true, new: true });

		return {
			orderId: newOrder._id,
			transactionId: newTx._id,
			externalId: apiResponse.id
		};

	} catch (err) {
		logger.error("Critical Error: API succeeded but local DB failed to sync.", err);
		// Note: At this point, the purchase exists externally.
		// You may need a reconciliation job or a highly descriptive error.
		throw new Error("LOCAL_SYNC_FAILED");
	}
};

export const ProcessBatchLumpsumOrder = async (orders: any[], { investorId, ip_address, bundleId, uniqueBundleOrderId, goalId }: any) => {
    return executeBatchCheckout({ groupId: uniqueBundleOrderId, investorId, kind: CHECKOUT_GROUP_KIND.LUMPSUM, ipAddress: ip_address, goalId,
        items: orders.map((item, i) => ({ ...item, sourceItemId: String(i), sourceBundleId: String(bundleId) })) });
};

export { getLumpsumObject,getSipData,getWithdrawalObject,TransformIndividualMutualFundData,TransformRawBundledMutualFundsData };
