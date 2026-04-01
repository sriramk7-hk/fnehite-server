
import { TRANSACTION_TYPE } from "../enums/funds";
import { fetchAUMData, fetchMultipleMutualFundsData } from "../utils/mutual-funds-analytics";
import { FUND_SUB_CATEGORIES_NAME } from "../constants/funds";
import { createMFOrder, getMFOrder, updateMFOrder } from "../utils/purchases/mfpurchases";
import { createOrder, updateOrderById, getOrderById } from "../models/transactionmasters/ordermaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { createTransaction, updateTransactionById, getTransactionById, getTransactionByOrderId, getTransactionsByOrderIds } from "../models/transactionmasters/transactionmaster";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE as TRANSACTION_TYPE_1, PAYMENT_STATUS } from "../enums/transaction";
import { logger } from "../utils/logger";
import { getIndividualFunds } from "../models/mutualfundsmaster";
import { createBatchMFOrder, generateUniqueBundleOrderId } from "../utils/purchases/mfpurchases";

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

	// let aumData = await fetchAUMData()

	return data.map((fund: any) => {

		let analytics = analyticsData.find((val: any) => val.schemeCode && val.schemeCode === fund.amfiId ? true : false)
		// let aum = aumData[fund.subCategory] || 0

		return {
			name: fund.schemeName,
			isin: fund.isin,
			amcLogo: fund.amcId?.image || "",
			lumpsum: getLumpsumObject(fund.thresholds),
			sip: getSipData(fund.thresholds),
			withdrawal: getWithdrawalObject(fund.thresholds),
			analytics: analytics,
			aum: 0
		}
	});
}

const TransformRawBundledMutualFundsData = (data: any) => {
	if (!Array.isArray(data)) return [];

	console.log("Raw Bundle Data: ", data)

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

    // 1. Fetch requirements for the external payload
    const investor = await getProfileById(investorId);
    const fund = await getFundByISIN(isin);
    const investmentAccount = await getInvestmentAccountByInvestorProfile(investorId);

    if (!investor) throw new Error('INVESTOR_NOT_FOUND');
    if (!fund) throw new Error('FUND_NOT_FOUND');
    if (!investmentAccount?.investaccountMasterId) throw new Error('INVESTMENT_ACCOUNT_REQUIRED');

    const payload = {
        mf_investment_account: investmentAccount.investaccountMasterId,
        scheme: fund.isin,
        amount: amount,
        user_ip: ipAddress,
    };

    // 2. Call Third Party API
    // We do this BEFORE creating local records to ensure we only save what actually exists externally
    const apiResponse = await createMFOrder(payload);

    // 3. Pass the response and local metadata to the processing function
    return { apiResponse, fundId: fund?._id };
};

export const FinalizeLocalOrderRecords = async (apiResponse: any, metadata: { uniqueBundleOrderId?: string, bundleId?: string, investorInternalId: any; fundInternalId: any; }) => {
    const { investorInternalId, fundInternalId, bundleId, uniqueBundleOrderId } = metadata;
    const amount = apiResponse.amount;

    try {
        // 1. Create local order
        const orderObj = {
            investorId: investorInternalId,
            orderType: ORDER_TYPE.LUMPSUM,
            totalAmount: amount,
            status: apiResponse.state || ORDER_STATUS.UNDER_REVIEW, // Use API state
            items: [{ fundId: fundInternalId, amount: amount }]
        } as any;
        if (bundleId) {
            orderObj.bundleId = bundleId
            orderObj.uniqueBundleOrderId = uniqueBundleOrderId
        }
        
        const newOrder = await createOrder(orderObj);

        // 2. Create local transaction
        const txObj = {
            orderId: newOrder._id,
            investorId: investorInternalId,
            fundId: fundInternalId,
            transactionType: TRANSACTION_TYPE_1.BUY,
            amount: amount,
            status: apiResponse.state === ORDER_STATUS.FAILED ? TRANSACTION_STATUS.FAILED : TRANSACTION_STATUS.PENDING,
            mfPurchaseReferenceId: apiResponse.id, // ID from the response
            mfPurchaseOldReferenceId: apiResponse.old_id
        };
        const newTx = await createTransaction(txObj);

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

 export const ProcessBatchLumpsumOrder = async (orders: any, { investorId, ip_address, bundleId, uniqueBundleOrderId }: any) => {

	const investor = await getProfileById(investorId);
	if (!investor) throw new Error('INVESTOR_NOT_FOUND');

	let funds = await getIndividualFunds()
	let fundMap = new Map()
	funds.map((val) => fundMap.set(val.isin, val._id.toString()))

	let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor._id));

	let mfPurchaseOrders = [] as any


	orders.map((val: any) => {

		mfPurchaseOrders.push({
			mf_investment_account: investmentAccount?.investaccountMasterId || "",
			scheme: val.isin,
			amount: val.amount,
			user_ip: ip_address,
		})
	})

	let mfPurchases = await createBatchMFOrder({
		mf_purchases: mfPurchaseOrders
	})

	if (mfPurchases.data && mfPurchases.data.length) {
		
		mfPurchases.data.map(async (order: any) => {
			let fundId = fundMap.get(order?.scheme)
			await FinalizeLocalOrderRecords(order, { bundleId, uniqueBundleOrderId, fundInternalId: fundId, investorInternalId: investor._id })
		})
	}
}

export { TransformRawBundledMutualFundsData, TransformIndividualMutualFundData, getLumpsumObject, getSipData, getWithdrawalObject }