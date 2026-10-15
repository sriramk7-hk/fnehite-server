import type { CollectionOutcome, PurchaseOutcome, PaymentAction, OrderType, PaymentStatus, PaymentItemStatus, TransactionPlanStatus } from '../enums/transaction';

export type PaymentSnapshot = {
    requiresReview: boolean;
    checkoutItems: { sourceItemId: string; isin: string; amount: number; orderId: string | null; errors: unknown }[];
    orderId: string;
    investorId: string;
    investmentType: OrderType;
    bundleId: string | null;
    attemptId: string | null;
    collectionOutcome: CollectionOutcome;
    purchaseStatus: PurchaseOutcome;
    allowedActions: PaymentAction[];
    amount: number;
    isConsentUpdated: boolean;
    isReviewCompleted: boolean;
    verificationPending: boolean;
    errorReason: string | null;
    items: {
        orderId: string;
        status: PaymentItemStatus;
        planStatus: TransactionPlanStatus | null;
        isConsentUpdated: boolean;
        amount: number;
        errorCode: string | null;
    }[];
    rawPaymentStatus: PaymentStatus | null;
    lastVerifiedAt: Date | null;
    isPaymentPending: boolean;
    isPaymentFailed: boolean;
    isPaymentSuccess: boolean;
    isOrderSuccess: boolean;
    isOrderComplete: boolean;
};
