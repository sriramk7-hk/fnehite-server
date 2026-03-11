
import { TRANSACTION_TYPE } from "../enums/funds";
import { fetchAUMData, fetchMultipleMutualFundsData } from "../utils/mutual-funds-analytics";
import { FUND_SUB_CATEGORIES_NAME } from "../constants/funds";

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

export { TransformRawBundledMutualFundsData, TransformIndividualMutualFundData, getLumpsumObject, getSipData, getWithdrawalObject }