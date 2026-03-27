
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

export const CreateLumpsumOrder = async (data: { investorId: string; isin: string; amount: number; ipAddress?: string; }) => {
    const { investorId, isin, amount, ipAddress } = data;

    // 1. Fetch local records
    const investor = await getProfileById(investorId);
    const fund = await getFundByISIN(isin);

    if (!investor) throw new Error('INVESTOR_NOT_FOUND');
    if (!fund) throw new Error('FUND_NOT_FOUND');

    // 2. Create local order
    const orderObj: any = {
        investorId: investor._id,
        orderType: ORDER_TYPE.LUMPSUM,
        totalAmount: amount,
        status: ORDER_STATUS.UNDER_REVIEW,
        items: [{ fundId: fund._id, amount: amount }]
    };
    const newOrder = await createOrder(orderObj);

    // 3. Create local transaction
    const txObj: any = {
        orderId: newOrder._id,
        investorId: investor._id,
        fundId: fund._id,
        transactionType: TRANSACTION_TYPE_1.BUY,
        amount: amount,
        status: TRANSACTION_STATUS.PENDING
    };
    const newTx = await createTransaction(txObj);

    // 4. Prepare External Payload
    let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor._id));
    const payload = {
        mf_investment_account: investmentAccount?.investaccountMasterId || "",
        scheme: fund.isin,
        amount: amount,
        user_ip: ipAddress,
    };

    try {
        const respData = await createMFOrder(payload);

        // Update with external references
        const externalRef = respData?.id || "";
        const oldExternalRef = respData?.old_id || 0;
        
        if (externalRef) {
            await updateTransactionById(String(newTx._id), { 
                mfPurchaseReferenceId: externalRef, 
                mfPurchaseOldReferenceId: oldExternalRef 
            });
        }

        await updateOrderById(String(newOrder._id), { status: respData?.state });

        return { orderId: newOrder._id, transactionId: newTx._id };
        
    } catch (err: any) {
        // Rollback/Mark status as failed locally
        await updateTransactionById(String(newTx._id), { status: TRANSACTION_STATUS.FAILED });
        await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.FAILED });
        
        // Re-throw to be handled by controller
        throw err;
    }
};

export { TransformRawBundledMutualFundsData, TransformIndividualMutualFundData, getLumpsumObject, getSipData, getWithdrawalObject }