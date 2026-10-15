
const FUND_PACKAGE = {
    INDIVIDUAL: "individual",
    BUNDLE: "bundle"
} as const;

const FUND_TYPE = {
    REGULAR: "regular",
    DIRECT: "direct"
}

const FUND_OPTION = {
    GROWTH: "growth",
    BONUS: "bonus",
    IDCW: "idcw",
    IDCW_DAILY: "idcw_daily",
    IDCW_WEEKLY: "idcw_weekly",
    IDCW_MONTHLY: "idcw_monthly",
    IDCW_FORT_NIGHT: "idcw_fortnightly",
    IDCW_QUATERLY: "idcw_quarterly",
    IDCW_HALF_YEARLY: "idcw_half_yearly",
    IDCW_ANNUAL: "idcw_annual",
    IDCW_FLEXI: "idcw_flexi"
}

const IDCW_OPTION = {
    REINVESTMENT: "reinvestment",
    PAYOUT: "payout"
}

const TRANSACTION_TYPE = {
    LUMPSUM: "lumpsum",
    WITHDRAWAL: "withdrawal",
    SIP: "sip"
} as const

const SIP_FREQUENCY = {
    DAILY: "daily",
    DAY_IN_A_WEEK: "day_in_a_week",
    FOUR_TIMES_A_MONTH: "four_times_a_month",
    DAY_IN_A_FORTNIGHT: "day_in_a_fortnight",
    TWICE_A_MONTH: "twice_a_month",
    MONTHLY: "monthly",
    QUARTERLY: "quarterly",
    HALF_YEARLY: "half_yearly",
    YEARLY: "yearly",
    SPORADIC: "sporadic"
} as const

const FUND_CATEGORY = {
    EQUITY: "equity",
    HYBRID: "hybrid",
    DEBT: "debt",
    LIQUID: "liquid",
    SOLUTION_ORIENTED: "solution_oriented",
    OTHER: "other"
} as const;

const FUND_SUB_CATEGORY = {
    LARGE_CAP: "large_cap",
    MID_CAP: "mid_cap",
    SMALL_CAP: "small_cap",
    LARGE_AND_MID_CAP: "large_and_mid_cap",
    FLEXI_CAP: "flexi_cap",
    MULTI_CAP: "multi_cap",
    SECTORAL_THEMATIC: "sectoral_thematic",
    INDEX_PASSIVE: "index_passive",
    ELSS: "elss",
    MULTI_ASSET: "multi_asset",
    EQUITY_HYBRID: "equity_hybrid",
    INFRASTRUCTURE: "infrastructure",
    PSU: "psu"
} as const;

const MUTUAL_FUNDS_ANALYTICS_TIMELINE = {
    FIVE_YEAR: "5_year",
    ONE_YEAR: "1_year",
    SIX_MONTH: "6_month",
    ONE_MONTH: "1_month",
    ONE_WEEK: "1_week",
}

export { FUND_PACKAGE, FUND_CATEGORY, MUTUAL_FUNDS_ANALYTICS_TIMELINE, FUND_SUB_CATEGORY, FUND_TYPE, IDCW_OPTION, FUND_OPTION, TRANSACTION_TYPE, SIP_FREQUENCY }

export const PURCHASE_TYPE = { LUMPSUM: TRANSACTION_TYPE.LUMPSUM, SIP: TRANSACTION_TYPE.SIP } as const;
export type PurchaseType = (typeof PURCHASE_TYPE)[keyof typeof PURCHASE_TYPE];
export type SipFrequency = (typeof SIP_FREQUENCY)[keyof typeof SIP_FREQUENCY];
