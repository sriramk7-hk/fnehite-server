# Lump-sum allocation lifecycle

Payment success records receipt of funds, not investment completion. Single,
premade, and cart purchases stay submitted while allocation is outstanding.
Transactions remain pending until the existing purchase-success webhook marks
them successful. Holdings and goal updates remain in that webhook.

## Stored allocation details

New `mf_purchase.successful` events whose purchase state is `successful` store
allocation details directly on the linked non-SIP lump-sum order. Bundle and cart
constituents each have their own order and retain their own allocation values.

| Provider field | Order field | MongoDB type |
| --- | --- | --- |
| `allotted_units` | `allottedUnits` | Decimal128 |
| `purchased_amount` | `purchasedAmount` | Decimal128 |
| `purchased_price` | `purchasedPrice` | Decimal128 |
| `allotted_nav_date` | `allottedNavDate` | Date |

The purchased amount is the actual investment amount; `totalAmount` remains the
requested amount. Valid non-negative decimals are stored without rounding;
decimal strings are converted directly to Decimal128. NAV dates must be valid
`YYYY-MM-DD` dates and are stored at midnight UTC.

Fields are optional with no zero defaults. Null, absent, or malformed values do
not erase previously stored details. Malformed fields are logged with purchase
and order identifiers, and valid fields still persist with the successful status.
No allocation is inferred from payment success, schedule dates, or other amounts.

This is storage only: no API response formatting or UI changes, historical
backfill, or new provider calls. SIP installments are excluded. Existing
transaction, holdings, goal, and reconciliation behavior is unchanged. No database
migration is required. Existing webhook deduplication still records the event
before processing, so a failure after that write can prevent the event retry from
being processed; this change does not redesign that behavior.

## Provider schedule and responses

Orders store the provider's scheduled_on as nullable scheduledOn (MongoDB Date).
API responses expose it as YYYY-MM-DD. The app labels it Scheduled processing
date: it is the provider's gateway submission schedule, not a guaranteed
allocation date. Missing dates are displayed as unavailable; no placement-date
fallback or calculated estimate is used.

The existing completion and status endpoints expose isPaymentSuccess,
isPaymentPending, isPaymentFailed, isOrderComplete, isOrderSuccess,
isAwaitingUnitsAllocation, scheduledOn, and per-order status/schedule entries.
Completion flags are true only after allocation succeeds. A bundle is complete
only when all children succeed. A shared schedule is returned only when all
awaiting children have the same known date.

Ship the frontend that accepts payment success/allocation waiting before
deploying the corrected server completion response. Older clients that require
isOrderComplete immediately after payment need the frontend update.

## Verification

In both server and app directories:

    npm run test:purchase-allocation
    npm run test:investment-amount

Server:

    npm run build
    npx tsc --noEmit

App:

    npm run lint
    npx tsc --noEmit

The tests isolate database/provider dependencies. They do not run a live payment,
webhook subscription, or production database repair.

## Existing-record repair

Run from the server directory with the intended environment configuration.
The script uses the existing MongoDB, Redis and provider clients.

    npm run repair:purchase-allocation -- --dry-run

Review the per-record report before applying:

    npm run repair:purchase-allocation -- --apply

No argument defaults to dry-run. Apply requires a MongoDB replica set or sharded
deployment supporting transactions and stops before changes if unsupported.
Order and transaction changes are committed together with version checks.
Each candidate is looked up again at the provider before applying; local
changes or allocation-success evidence cause it to be skipped.

Eligible records are non-SIP lump-sum purchases with successful payment and a
provider-submitted purchase. Premature successful statuses become submitted /
pending, and valid schedules are backfilled. Provider-successful records,
unknown references, failed lookups, and conflicting allocation evidence are
skipped. Existing folio numbers alone are not proof of allocation.

The script is rerunnable. It does not replay webhooks or adjust holdings or goal
balances. Reports explicitly flag that financial totals are unchanged; existing
discrepancies, particularly record-only-minor holdings, require separate review.
After applying repairs, rerun dry-run to verify the corrected records report already_correct.
