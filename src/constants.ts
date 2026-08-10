
const DEVELOPMENT = 'development'
const PRODUCTION = 'production'

const FAIL = "fail"
const ERROR = "error"
const SUCCESS = "success"

const REFERSH_TOKEN = "REFERSH_TOKEN"
const SEVEN_DAYS_MILLISECONDS = 604800000
const COOKIES_SECURE = false
const RELATIONAL_DB_NAMES = {
    USERS: "users",
    PROFILES: "profiles",
    MEMBERS: "members",
    FUNDS: "mutualfund",
    INVESTOR_PROFILE: "investorprofile",
    TRANSACTIONS: "transactions",
    PAYMENTS: "payments",
    BANK_ACCOUNTS: "bankaccount",
    VERIFICATION_TRANSACTIONS: "verificationtransactions",
    AMCS: "amc",
    ORDERS: "order",
    MANDATES: "mandates",
    HOLDINGS: "holdings",
    GOALS: "goals",
    WEBHOOKS_NOTIFICATIONS: "webhooksnotifications",
    WEBHOOKS_EVENTS: "webhooksevents",
    INVESTMENT_ACCOUNT: "investmentaccount",
    MEDIA: "media",
    MEMORIES: "memories",
    RELATED_PARTIES: "relatedparties",
    CONSENT_RECORDS: "consentrecords"
}

const ERROR_TYPES = {
    OPERATIONAL_ERROR: "OPERATIONAL ERROR",
    PROGRAMMING_ERROR: "PROGRAMMING ERROR",
    SERVER_ERROR: "SERVER ERROR"
}
const REDIS_CACHE_KEY_HEADER = {
    REQUEST_CACHE: "redis-request-cache:",
    MUTUAL_FUNDS_ANALYTICS_DATA: "mutual-funds-analytics-isin-",
    AUM_BY_SCHEME: "aum-by-scheme",
    SCHEME_WISE_RETURNS: "scheme-wise-returns",
    INVESTMENT_ACCOUNT_WISE_RETURNS: "investment-account-wise-returns"
}

const REDIS_TIME_DURATIONS = {
    ONE_MINUTE: 60,
    FIVE_MINUTES: 300,
    TEN_MINUTES: 600,
    THIRTY_MINUTES: 1800,
    ONE_HOUR: 3600,
    SIX_HOURS: 21600,
    TWELVE_HOURS: 43200,
    ONE_DAY: 86400,
    SEVEN_DAYS: 604800,
    FIFTEEN_DAYS: 1296000,
    THIRTY_DAYS: 2592000
}

const RECORD_ONLY_MINOR = {
    // Minimum interval between two FP-side reconciliation runs for the same record-only
    // minor. 24h in prod. Drop to something small (e.g. 10_000 ms) when testing so every
    // pull-to-refresh re-syncs with FP.
    RECONCILE_COOLDOWN_MS: 30000 // 24 * 60 * 60 * 1000,
}

export default { REDIS_TIME_DURATIONS, FAIL, ERROR, SUCCESS, PRODUCTION, REDIS_CACHE_KEY_HEADER, RELATIONAL_DB_NAMES, DEVELOPMENT, REFERSH_TOKEN, COOKIES_SECURE, SEVEN_DAYS_MILLISECONDS, ERROR_TYPES, RECORD_ONLY_MINOR }