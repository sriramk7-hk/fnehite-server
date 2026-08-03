
const SIP = "SIP"
const LUMPSUM = "LUMPSUM"
const PREMADE = "PREMADE"

const ORDER_TYPE = {
    SIP: SIP, LUMPSUM: LUMPSUM, PREMADE: PREMADE
}

const ORDER_STATUS = {
    UNDER_REVIEW: "under_review",
    PENDING: "pending",
    CONFIRMED: "confirmed",
    SUBMITTED: "submitted",
    SUCCESSFUL: "successful",
    FAILED: "failed",
    CANCELLED: "cancelled",
    REVERSED: "reversed"
}

const ORDER_STATUS_TEXT = {
    [ORDER_STATUS.UNDER_REVIEW]: "Under Review",
    [ORDER_STATUS.PENDING]: "Order Pending",
    [ORDER_STATUS.CONFIRMED]: "Confirmed",
    [ORDER_STATUS.SUBMITTED]: "Submitted",
    [ORDER_STATUS.SUCCESSFUL]: "Successful",
    [ORDER_STATUS.FAILED]: "Failed",
    [ORDER_STATUS.CANCELLED]: "Cancelled",
    [ORDER_STATUS.REVERSED]: "Reversed"
}

const TRANSACTION_TYPE = {
    BUY: "buy",
    SELL: "sell"
}

const TRANSACTION_PLAN_STATUS = {
    CREATED: "created",
    ACTIVE: "active",
    CANCELLED: "cancelled",
    COMPLETED: "completed",
    FAILED: "failed",
    REVIEW_COMPLETED: "review_completed",
    CONFIRMED: "confirmed",
    SUBMITTED: "submitted"
}

const TRANSACTION_PLAN_LABELS = {
    [TRANSACTION_PLAN_STATUS.CREATED]: "Created",
    [TRANSACTION_PLAN_STATUS.ACTIVE]: "Active",
    [TRANSACTION_PLAN_STATUS.CANCELLED]: "Cancelled",
    [TRANSACTION_PLAN_STATUS.COMPLETED]: "Completed",
    [TRANSACTION_PLAN_STATUS.FAILED]: "Failed",
    [TRANSACTION_PLAN_STATUS.REVIEW_COMPLETED]: "Review Completed",
    [TRANSACTION_PLAN_STATUS.CONFIRMED]: "Confirmed",
    [TRANSACTION_PLAN_STATUS.SUBMITTED]: "Submitted"
}


const TRANSACTION_STATUS = {
    PENDING: "pending",
    SUCCESS: "success",
    FAILED: "failed",
    CANCELLED: "cancelled"
}

const PAYMENT_METHODS = {
    ACH: 'ACH',
    WIRE: 'WIRE',
    MANDATE: 'MANDATE',
    UPI: 'UPI'
}

const PAYMENT_STATUS = {
    INITIATED: 'initiated',
    SUCCESS: 'success',
    FAILED: 'failed',
    PENDING: 'pending',
    APPROVED: 'approved',
    SUBMITTED: 'submitted'
}

const MANDATE_STATUS = {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    PENDING_AUTH: 'pending_auth'
}

const MANDATE_MAX_LIMIT = 100000 // Rs. 1,00,000 - can be made dynamic based on user profile or other factors in the future. This is just a placeholder for now.
const MANDATE_TYPE = {
    E_MANDATE: 'E_MANDATE',
    UPI: "UPI"
}

const FAILURE_CODES = {
    PAYMENT_FAILED_BY_USER: 'payment_failed_by_user',
    PAYMENT_FAILURE: 'payment_failure',
    ORDER_EXPIRY: 'order_expiry'
}

const SIP_CANCELLATION_CODE = {
    AMOUNT_NOT_AVAILABLE: "amount_not_available",
    INVESTMENT_RETURNS_NOT_AS_EXPECTED: "investment_returns_not_as_expected",
    EXIT_LOAD_NOT_AS_EXPECTED: "exit_load_not_as_expected",
    SWITCH_TO_OTHER_SCHEME: "switch_to_other_scheme",
    FUND_MANAGER_CHANGED: "fund_manager_changed",
    INVESTMENT_GOAL_COMPLETE: "investment_goal_complete",
    MANDATE_NOT_READY: "mandate_not_ready",
    INVEST_LATER: "invest_later",
    CUSTOMER_SUPPORT_NOT_SATISFACTORY: "customer_support_not_satisfactory",
    AMC_SUPPORT_NOT_SATISFACTORY: "amc_support_not_satisfactory",
    CUSTOM_REASON: "custom_reason",
} as const

type SipCancellationCode = (typeof SIP_CANCELLATION_CODE)[keyof typeof SIP_CANCELLATION_CODE]

const CONSENT_TYPE = {
    PURCHASE: "PURCHASE",
    SIP: "SIP",
    REDEMPTION: "REDEMPTION",
} as const

type ConsentType = (typeof CONSENT_TYPE)[keyof typeof CONSENT_TYPE]

const CONSENT_STATUS = {
    PENDING: "pending",
    VERIFIED: "verified",
    FAILED: "failed",
    EXPIRED: "expired",
} as const

type ConsentStatus = (typeof CONSENT_STATUS)[keyof typeof CONSENT_STATUS]

const CONSENT_VERIFIED_VIA = {
    EMAIL: "email",
    PHONE: "phone",
} as const

export { SIP, LUMPSUM, PREMADE, ORDER_TYPE, TRANSACTION_PLAN_LABELS, ORDER_STATUS_TEXT, TRANSACTION_PLAN_STATUS, ORDER_STATUS, TRANSACTION_TYPE, TRANSACTION_STATUS, PAYMENT_METHODS, PAYMENT_STATUS, MANDATE_STATUS, MANDATE_TYPE, MANDATE_MAX_LIMIT, FAILURE_CODES, SIP_CANCELLATION_CODE, CONSENT_TYPE, CONSENT_STATUS, CONSENT_VERIFIED_VIA }
export type { SipCancellationCode, ConsentType, ConsentStatus }