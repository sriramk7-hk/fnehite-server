import type { PaymentSnapshot as ServerSnapshot } from '../src/types/payment';
import type { PaymentSnapshot as ClientSnapshot } from '../../fnehite-mvp/types/payment';
import { PAYMENT_ACTION, COLLECTION_OUTCOME, ORDER_TYPE, CHECKOUT_GROUP_KIND, PAYMENT_EVENT_STATE } from '../src/enums/transaction';
import type { CheckoutGroupKind, PaymentEventState, PaymentOperationState } from '../src/enums/transaction';
import { PAYMENT_STEP_STATUS, PAYMENT_STEP_ID } from '../../fnehite-mvp/enums/payment';
import type { PaymentStepStatus, PaymentStepId } from '../../fnehite-mvp/enums/payment';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
type CommonFields = 'investmentType' | 'collectionOutcome' | 'purchaseStatus' | 'allowedActions' | 'items';
type AlignedSnapshots = Expect<Equal<Pick<ServerSnapshot, CommonFields>, Pick<ClientSnapshot, CommonFields>>>;

declare const server: ServerSnapshot;
declare const client: ClientSnapshot;
server.allowedActions.push(PAYMENT_ACTION.RETRY);
client.allowedActions.push(PAYMENT_ACTION.RETRY);
server.collectionOutcome = COLLECTION_OUTCOME.FAILED;
client.investmentType = ORDER_TYPE.SIP;
const kind: CheckoutGroupKind = CHECKOUT_GROUP_KIND.SIP;
const event: PaymentEventState = PAYMENT_EVENT_STATE.PENDING;
const step: PaymentStepStatus = PAYMENT_STEP_STATUS.FAILED;
const stepId: PaymentStepId = PAYMENT_STEP_ID.FINALIZE;
// @ts-expect-error Unsupported server action must not widen to string.
server.allowedActions.push('retry_again');
// @ts-expect-error Unsupported client action must not widen to string.
client.allowedActions.push('retry_again');
// @ts-expect-error Collection outcomes are not raw provider statuses.
server.collectionOutcome = 'approved';
// @ts-expect-error Investment types are a finite contract.
client.investmentType = 'recurring';
// @ts-expect-error Item status is a finite contract.
client.items[0]!.status = 'settled';
// @ts-expect-error Invalid plan statuses are rejected.
server.items[0]!.planStatus = 'activating';
// @ts-expect-error Checkout kind must not widen to string.
const invalidKind: CheckoutGroupKind = 'OTHER';
// @ts-expect-error Inbox states must not widen to string.
const invalidEvent: PaymentEventState = 'done';
// @ts-expect-error Operation states must not widen to string.
const invalidOperation: PaymentOperationState = 'done';
// @ts-expect-error Step statuses must not widen to string.
const invalidStep: PaymentStepStatus = 'loading';
// @ts-expect-error Step identifiers must not widen to string.
const invalidStepId: PaymentStepId = 'finish';
