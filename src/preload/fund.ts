import { FUND_CATEGORY } from "../enums/funds";
import { FUND_SUB_CATEGORY } from "../enums/funds";

const INDIVIDUAL_FUNDS = [
	{
		"isin": "INF209K01090",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.LARGE_CAP,
		"amc": "B",
	},
	{
		"isin": "INF209K01108",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.MID_CAP,
		"amc": "B"
	},
	{
		"isin": "INF209K01132",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.SMALL_CAP,
		"amc": "B"
	},
	{
		"isin": "INF209K01140",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.MID_CAP,
		"amc": "B"
	},
	{
		"isin": "INF109K01365",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.LARGE_AND_MID_CAP,
		"amc": "P"
	},
	{
		"isin": "INF109K01399",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.EQUITY_HYBRID,
		"amc": "P"
	},
	{
		"isin": "INF109K01381",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.FLEXI_CAP,
		"amc": "P"
	},
	{
		"isin": "INF109K01407",
		"category": FUND_CATEGORY.EQUITY,
		"subCategory": FUND_SUB_CATEGORY.LARGE_CAP,
		"amc": "P"
	}
] as const;

const BUNDLE_FUNDS = [
	{
		"name": "Balanced",
		"id": "balanced",
		"constituents": [
			{ "isin": "INF209K01090", "percentage": 25 },
			{ "isin": "INF209K01108", "percentage": 25 },
			{ "isin": "INF109K01365", "percentage": 25 },
			{ "isin": "INF109K01399", "percentage": 25 }
		],
	},
	{
		"name": "Aggressive",
		"id": "aggressive",
		"constituents": [
			{ "isin": "INF209K01090", "percentage": 40 },
			{ "isin": "INF209K01108", "percentage": 30 },
			{ "isin": "INF109K01365", "percentage": 20 },
			{ "isin": "INF109K01399", "percentage": 10 }
		],
	},
	{
		"name": "Conservative",
		"id": "conservative",
		"constituents": [
			{ "isin": "INF209K01090", "percentage": 10 },
			{ "isin": "INF209K01108", "percentage": 20 },
			{ "isin": "INF109K01365", "percentage": 30 },
			{ "isin": "INF109K01399", "percentage": 40 }
		],
	}
] as const;

export { INDIVIDUAL_FUNDS, BUNDLE_FUNDS }