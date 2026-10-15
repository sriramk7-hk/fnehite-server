
const SIP = "SIP"
const LUMPSUM = "LUMPSUM"
const PREMADE = "PREMADE"

const ORDER_TYPE = {
    SIP: SIP, LUMPSUM: LUMPSUM, PREMADE: PREMADE
} as const

const ORDER_STATUS = {
    UNDER_REVIEW: "under_review",
    PENDING: "pending",
    CONFIRMED: "confirmed",
    SUBMITTED: "submitted",
    SUCCESSFUL: "successful",
    FAILED: "failed",
    CANCELLED: "cancelled",
    REVERSED: "reversed"
} as const

const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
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
} as const

const TRANSACTION_PLAN_LABELS: Record<TransactionPlanStatus, string> = {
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
} as const

const PAYMENT_METHODS = {
    NETBANKING: 'NETBANKING',
    ACH: 'ACH',
    WIRE: 'WIRE',
    MANDATE: 'MANDATE',
    UPI: 'UPI'
} as const

const PAYMENT_STATUS = {
    CREATING: 'creating',
    UNKNOWN: 'unknown',
    REJECTED: 'rejected',
    INITIATED: 'initiated',
    SUCCESS: 'success',
    FAILED: 'failed',
    PENDING: 'pending',
    APPROVED: 'approved',
    SUBMITTED: 'submitted'
} as const

const MANDATE_STATUS = {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    PENDING_AUTH: 'pending_auth'
} as const

const MANDATE_MAX_LIMIT = 100000 // Rs. 1,00,000 - can be made dynamic based on user profile or other factors in the future. This is just a placeholder for now.
const MANDATE_TYPE = {
    E_MANDATE: 'E_MANDATE',
    UPI: "UPI"
}

const FAILURE_CODES = {
    PAYMENT_FAILED_BY_USER: 'payment_failed_by_user',
    PAYMENT_FAILURE: 'payment_failure',
    ORDER_EXPIRY: 'order_expiry'
} as const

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

const PAYMENT_OPERATION_STATE = {
    RUNNING: 'running',
    COMPLETE: 'complete',
    UNCERTAIN: 'uncertain',
} as const

type PaymentOperationState = (typeof PAYMENT_OPERATION_STATE)[keyof typeof PAYMENT_OPERATION_STATE]

const PAYMENT_EVENT_STATE = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETE: 'complete',
} as const

type PaymentEventState = (typeof PAYMENT_EVENT_STATE)[keyof typeof PAYMENT_EVENT_STATE]

const CHECKOUT_GROUP_KIND = {
    LUMPSUM,
    SIP,
} as const

type CheckoutGroupKind = (typeof CHECKOUT_GROUP_KIND)[keyof typeof CHECKOUT_GROUP_KIND]

const CHECKOUT_GROUP_STATE = {
    CREATING: 'creating',
    REVIEW: 'review',
    ACCEPTED: 'accepted',
    UNCERTAIN: 'uncertain',
} as const

type CheckoutGroupState = (typeof CHECKOUT_GROUP_STATE)[keyof typeof CHECKOUT_GROUP_STATE]

export { CHECKOUT_GROUP_KIND, CHECKOUT_GROUP_STATE, CONSENT_STATUS, CONSENT_TYPE, CONSENT_VERIFIED_VIA, FAILURE_CODES, LUMPSUM, MANDATE_MAX_LIMIT, MANDATE_STATUS, MANDATE_TYPE, ORDER_STATUS, ORDER_STATUS_TEXT, ORDER_TYPE, PAYMENT_EVENT_STATE, PAYMENT_METHODS, PAYMENT_OPERATION_STATE, PAYMENT_STATUS, PREMADE, SIP, SIP_CANCELLATION_CODE, TRANSACTION_PLAN_LABELS, TRANSACTION_PLAN_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE }
export type { CheckoutGroupKind, CheckoutGroupState, ConsentStatus, ConsentType, PaymentEventState, PaymentOperationState, SipCancellationCode }

export const COLLECTION_OUTCOME = {
    NOT_STARTED: 'not_started',
    PENDING: 'pending',
    RECEIVED: 'received',
    FAILED: 'failed',
    UNRESOLVED: 'unresolved',
} as const;

export const PURCHASE_OUTCOME = {
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
    PARTIAL: 'partial',
    UNRESOLVED: 'unresolved',
} as const;

export const PAYMENT_ACTION = {
    CHECK_STATUS: 'check_status',
    RETURN_TO_ORDERS: 'return_to_orders',
    CONSENT: 'consent',
    PAY: 'pay',
    RESUME: 'resume',
    RETRY: 'retry',
    ACCEPT_SELECTION: 'accept_selection',
} as const;

export const PAYMENT_ITEM_STATUS = { ...ORDER_STATUS, UNKNOWN: 'unknown' } as const;
export type CollectionOutcome = (typeof COLLECTION_OUTCOME)[keyof typeof COLLECTION_OUTCOME];
export type PurchaseOutcome = (typeof PURCHASE_OUTCOME)[keyof typeof PURCHASE_OUTCOME];
export type PaymentAction = (typeof PAYMENT_ACTION)[keyof typeof PAYMENT_ACTION];
export type OrderType = (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];
export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];
export type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS];
export type PaymentItemStatus = (typeof PAYMENT_ITEM_STATUS)[keyof typeof PAYMENT_ITEM_STATUS];
export type TransactionPlanStatus = (typeof TRANSACTION_PLAN_STATUS)[keyof typeof TRANSACTION_PLAN_STATUS];
export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const CHECKOUT_ITEM_ERROR = {
    LOCAL_SYNC_PENDING: 'LOCAL_SYNC_PENDING',
    PROVIDER_RESULT_PENDING: 'PROVIDER_RESULT_PENDING',
} as const;

export const PROVIDER_MANDATE_STATUS = {
    CREATED: 'created',
    RECEIVED: 'received',
    SUBMITTED: 'submitted',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    CANCELLED: 'cancelled',
} as const;

export const PURCHASE_GATEWAY = {
    RTA: 'rta',
    ONDC: 'ondc',
} as const;
