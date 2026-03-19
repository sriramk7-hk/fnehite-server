
const SIP = "SIP"
const LUMPSUM = "LUMPSUM"
const PREMADE = "PREMADE"

const ORDER_TYPE = {
    SIP: SIP, LUMPSUM: LUMPSUM, PREMADE: PREMADE
}

const ORDER_STATUS = {
    PAYMENT_PENDING: "payment_pending",
    PROCESSING: "processing",
    PARTIAL_SUCCESS: "partial_success",
    COMPLETED: "completed",
    FAILED: "failed"
}

const TRANSACTION_TYPE = {
    BUY: "buy",
    SELL: "sell"
}

const MF_PURCHASES_STATUS = {
    PENDING: "pending",
    CONFIRMED: "confirmed",
    SUBMITTED: "submitted",
    SUCCESSFUL: "successful",
    FAILED: "failed",
    CANCELLED: "cancelled",
    REVERSED: "reversed"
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
    FAILED: "failed"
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
    REFUNDED: 'refunded',
    PROCESSING: 'processing'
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

export { SIP, LUMPSUM, PREMADE, ORDER_TYPE, MF_PURCHASES_STATUS, TRANSACTION_PLAN_LABELS, TRANSACTION_PLAN_STATUS, ORDER_STATUS, TRANSACTION_TYPE, TRANSACTION_STATUS, PAYMENT_METHODS, PAYMENT_STATUS, MANDATE_STATUS, MANDATE_TYPE, MANDATE_MAX_LIMIT }