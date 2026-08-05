
const INVESTOR_TYPE = "individual"
const DEFAULT_ISD = "91"
const INVESTOR_HOLDING_TYPE = {
    SINGLE: "single",
} as const

const TAX_STATUS = {
    RESIDENT_INDIVIDUAL: "resident_individual",
    NRI: "nri",
    RESIDENT_MINOR: "resident_minor",
    NRI_MINOR: "non_resident_minor_nro"
} as const

const GENDER = {
    MALE: "male",
    FEMALE: "female",
    TRANSGENDER: "transgender"
} as const

const OCCUPATION = {
    BUSINESS: "business",
    PROFESSIONAL: "professional",
    RETIRED: "retired",
    HOUSE_WIFE: "house_wife",
    STUDENT: "student",
    PUBLIC_SECTOR_SERVICE: "public_sector_service",
    PRIVATE_SECTOR_SERVICE: "private_sector_service",
    GOVERNMENT_SERVICE: "government_service",
    AGRICULTURE: "agriculture",
    OTHERS: "others",
    DOCTOR: "doctor",
    FOREX_DEALER: "forex_dealer",
    SERVICE: "service"
} as const

const WEALTH_SOURCE = {
    SALARY: "salary",
    BUSINESS: "business",
    GIFT: "gift",
    ANCESTRAL_PROPERTY: "ancestral_property",
    RENTAL_INCOME: "rental_income",
    PRIZE_MONEY: "prize_money",
    ROYALTY: "royalty",
    OTHERS: "others"
} as const

const INCOME_SLAB = {
    UPTO_1_LAKH: "upto_1lakh",
    ABOVE_1_LAKH_UPTO_5_LAKH: "above_1lakh_upto_5lakh",
    ABOVE_5_LAKH_UPTO_10_LAKH: "above_5lakh_upto_10lakh",
    ABOVE_10_LAKH_UPTO_25_LAKH: "above_10lakh_upto_25lakh",
    ABOVE_25_LAKH_UPTO_1_CR: "above_25lakh_upto_1cr",
    ABOVE_1_CR: "above_1cr"
} as const

const POLITICALLY_EXPOSED = {
    PEP_EXPOSED: "pep_exposed",
    PEP_RELATED: "pep_related",
    NOT_APPLICABLE: "not_applicable"
} as const

const TYPE_OF_BANK_ACCOUNT = {
    SAVINGS: "savings",
    CURRENT: "current",
    NRE: "nre",
    NRO: "nro",
    FCNR: "fcnr"
} as const

const BELONGS_TO = {
    SELF: "self",
    SPOUSE: "spouse",
    DEPENDENT_CHILDREN: "dependent_children",
    DEPENDENT_SIBLINGS: "dependent_siblings",
    DEPENDENT_PARENTS: "dependent_parents",
    GUARDIAN: "guardian",
    PMS: "pms",
    CUSTODIAN: "custodian",
    POA: "poa"
} as const

const NATURE_OF_ADDRESS = {
    RESIDENTIAL: "residential",
    BUSINESS: "business_location",
    REGISTERED_OFFICE: "registered_office",
} as const;

const EMPLOYMENT_STATUS = {
    EMPLOYED: "employed",
    NOT_EMPLOYED: "not_employed",
} as const;

const RELATIONSHIP = {
    FATHER: "father",
    MOTHER: "mother",
    COURT_APPOINTED_LEGAL_GUARDIAN: "court_appointed_legal_guardian",
    AUNT: "aunt",
    BROTHER_IN_LAW: "brother_in_law",
    BROTHER: "brother",
    DAUGHTER: "daughter",
    DAUGHTER_IN_LAW: "daughter_in_law",
    FATHER_IN_LAW: "father_in_law",
    GRAND_DAUGHTER: "grand_daughter",
    GRAND_FATHER: "grand_father",
    GRAND_MOTHER: "grand_mother",
    GRAND_SON: "grand_son",
    MOTHER_IN_LAW: "mother_in_law",
    NEPHEW: "nephew",
    NIECE: "niece",
    SISTER: "sister",
    SISTER_IN_LAW: "sister_in_law",
    SON: "son",
    SON_IN_LAW: "son_in_law",
    SPOUSE: "spouse",
    UNCLE: "uncle",
    OTHERS: "others"
} as const

const INVESTING_EXPERIENCE = {
    BEGINNER: "beginner",
    INTERMEDIATE: "intermediate",
    ADVANCED: "advanced"
} as const

const RISK_TOLERANCE = {
    VERY_LARGE: "very_large",
    LARGE: "large",
    MEDIUM: "medium",
    SMALL: "small",
    VERY_SMALL: "very_small"
} as const

const INVESTING_TIME_LINE = {
    UPTO_1_YEAR: "upto_1_year",
    UPTO_3_YEAR: "upto_3_year",
    UPTO_5_YEAR: "upto_5_year",
    UPTO_10_YEAR: "upto_10_year",
    ABOVE_10_YEAR: "above_10_year"
}

const GOAL_STATUS = {
    ACTIVE: "active",
    ACHIEVED: "achieved",
    CANCELLED: "cancelled",
    PAUSED: "paused",
}

const GOAL_CATEGORIES = {
    EDUCATION: "education",
    VEHICLE: "vehicle",
    HOME: "home",
    GADGETS: "gadgets",
    VACATION: "vacation",
    OTHER: "other",
    HIGHER_EDUCATION: "higher_education",
    OVERSEAS_EDUCATION: "overseas_education",
    MARRIAGE: "marriage",
    FIRST_BUSINESS: "first_business",
    FIRST_HOME: "first_home",
    DREAM_TRAVEL: "dream_travel",
    EMERGENCY_FUND: "emergency_fund",
    CUSTOM: "custom",
} as const

const REPORT_TYPE = {
    MF_INVESTMENT_ACCOUNT_WISE_RETURNS: "mf_investment_account_wise_returns",
    SCHEME_WISE_RETURNS: "scheme_wise_returns",
    FUND_SCHEME_WISE_AUM: "fund_scheme_wise_aum",
} as const

export { INVESTOR_TYPE, TAX_STATUS, GOAL_STATUS, GENDER, OCCUPATION, INVESTING_TIME_LINE, WEALTH_SOURCE, INVESTOR_HOLDING_TYPE, EMPLOYMENT_STATUS, INCOME_SLAB, DEFAULT_ISD, POLITICALLY_EXPOSED, TYPE_OF_BANK_ACCOUNT, BELONGS_TO, NATURE_OF_ADDRESS, RELATIONSHIP, INVESTING_EXPERIENCE, RISK_TOLERANCE, GOAL_CATEGORIES, REPORT_TYPE }