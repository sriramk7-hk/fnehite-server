
import { TRANSACTION_TYPE } from "../enums/funds";

function getLumpsumObject(thresholds: any[]): any {
	if (!Array.isArray(thresholds)) return null;
	const th = thresholds.find(t => t.type === TRANSACTION_TYPE.LUMPSUM);
	if (!th) return null;
	return {
		amountMin: th.amountMin,
		amountMax: th.amountMax,
		amountMultiples: th.amountMultiples,
		dates: th.dates,
	};
}

function getSipObject(thresholds: any[]): any {
	if (!Array.isArray(thresholds)) return null;
	const th = thresholds.find(t => t.type === TRANSACTION_TYPE.SIP);
	if (!th) return null;
	return {
		frequency: th.frequency,
		amountMin: th.amountMin,
		additionalAmountMin: th.additionalAmountMin,
		amountMax: th.amountMax,
		additionalAmountMax: th.additionalAmountMax,
		amountMultiples: th.amountMultiples,
		additionalAmountMultiples: th.additionalAmountMultiples,
		installmentsMin: th.installmentsMin,
		dates: th.dates,
	};
}

function getWithdrawalObject(thresholds: any[]): any {
	if (!Array.isArray(thresholds)) return null;
	const th = thresholds.find(t => t.type === TRANSACTION_TYPE.WITHDRAWAL);
	if (!th) return null;
	return {
		amountMin: th.amountMin,
		amountMax: th.amountMax,
		amountMultiples: th.amountMultiples,
		dates: th.dates,
	};
}

const TransformIndividualMutualFundData = (data: any) => {
	if (!data) return [];

	return data.map((fund: any) => ({
		name: fund.schemeName,
		isin: fund.isin,
		amcLogo: fund.amcId?.image || "",
		lumpsum: getLumpsumObject(fund.thresholds),
		sip: getSipObject(fund.thresholds),
		withdrawal: getWithdrawalObject(fund.thresholds)
	}));
}

const TransformRawBundledMutualFundsData = (data: any) => {
	if (!Array.isArray(data)) return [];

	return data.map((bundle: any) => {
		// Group bundleConstituents by subCategory
		const subCategoryMap: Record<string, any> = {};

		(bundle.bundleConstituents || []).forEach((constituent: any) => {
			const fund = constituent.fundId;
			if (!fund) return;
			const subCategory = fund.subCategory || "Other";
			if (!subCategoryMap[subCategory]) {
				subCategoryMap[subCategory] = {
					subCategory,
					percentage: 0,
					items: []
				};
			}

			// Add fund info to items
			subCategoryMap[subCategory].items.push({
				isin: fund.isin,
				name: fund.fundName,
				amcLogo: fund.amcId?.image || "",
				percentage: constituent.percentage || 0,
				lumpsum: getLumpsumObject(fund.thresholds),
				sip: getSipObject(fund.thresholds),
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

export { TransformRawBundledMutualFundsData, TransformIndividualMutualFundData, getLumpsumObject, getSipObject, getWithdrawalObject }