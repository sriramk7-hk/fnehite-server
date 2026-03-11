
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

export { SIP, LUMPSUM, PREMADE, ORDER_TYPE, MF_PURCHASES_STATUS, ORDER_STATUS, TRANSACTION_TYPE, TRANSACTION_STATUS, PAYMENT_METHODS, PAYMENT_STATUS, MANDATE_STATUS }