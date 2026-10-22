# FINHITE — Backend Server

Node.js / TypeScript API server powering the FINHITE mobile app. Wraps the Fintech Primitives + Cybrilla POA mutual-funds APIs, manages investor onboarding & KYC, orchestrates orders / SIPs / mandates, and serves webhooks and postbacks.

## Stack

- **Runtime:** Node.js **22.15.1**
- **Language:** TypeScript `~5.9`
- **Framework:** Express `5.x`
- **Database:** MongoDB via Mongoose `8.x` (+ `mongoose-paginate-v2`)
- **Cache / queues:** Redis `5.x`, BullMQ `5.x`, `node-cron`
- **Auth:** Passport JWT (`passport-jwt`, `express-jwt`, `jsonwebtoken`), bcrypt
- **Storage:** AWS SDK v3 for S3 (used against Cloudflare R2)
- **Email / SMS:** Resend (email OTP), Fast2SMS (phone OTP)
- **Validation:** Zod
- **Logging:** Winston + morgan; `error.log`, `info.log`
- **Misc:** cheerio, xlsx, date-fns, nanoid, http-status

## Prerequisites

- Node.js **22.15.1**
- MongoDB (local or hosted) — connection via `MONGO_HOST`, `MONGO_PORT`, `MONGO_DB`
- Redis — `REDIS_URL` (defaults to `redis://localhost:6379`)
- Credentials for third-party providers you plan to hit (Fintech Primitives, Cybrilla POA, Resend, Fast2SMS, Cloudflare R2)

## Getting started

```bash
yarn install                   # or: npm install
cp .env_template .env          # then fill in secrets
yarn dev                       # nodemon → ts-node src/app.ts
```

The server listens on `PORT` (default `3000`). Base URL: `http://localhost:3000`.

## Available scripts

| Command       | Purpose                                                    |
| ------------- | ---------------------------------------------------------- |
| `yarn dev`    | Start with `nodemon` (watches `src/`, runs via `ts-node`)  |
| `yarn build`  | Bundle to `dist/server.js` with esbuild (node22, external deps) |

Run the built server with `node dist/server.js` (ensure `.env` is available in cwd).

## Environment variables

See `.env_template` for the full set. Key groups:

- **Runtime:** `PORT`, `NODE_ENV`, `DOMAIN` (public server origin for webhooks and postbacks)
- **Datastore:** `MONGO_HOST`, `MONGO_PORT`, `MONGO_DB`, `REDIS_URL`
- **JWT:** `ACCESS_SECRET`, `ACCESS_EXPIRES_IN`, `REFRESH_SECRET`, `REFRESH_EXPIRES_IN`, `TOKEN_ALGORITHM`, `TOKEN_ISSUER`
- **Contact OTP token:** `CONTACT_VERIFICATION_SECRET`, `CONTACT_VERIFICATION_EXPIRES_IN`
- **Email OTP (Resend):** `RESEND_API_KEY`, `EMAIL_FROM`
- **Phone OTP (Fast2SMS):** `SMS_LOG_ONLY` (set `false` to enable real sends), `FAST2SMS_API_KEY`, `FAST2SMS_ROUTE`, `FAST2SMS_SENDER_ID`, `FAST2SMS_TEMPLATE_ID`
- **Fintech Primitives:** `FINTECH_PRIMITIVES_TARGET`, `BASE_URL`, `FINTECH_PRIMITIVES_TENANT_ID`, `FINTECH_PRIMITIVES_CLIENT_ID`, `FINTECH_PRIMITIVES_CLIENT_SECRET`, `FINTECH_PRIMITIVES_GRANT_TYPE`, `FP_HMAC_KEY`
- **Cybrilla POA gateway:** `POA_BASE_URL`, `CYBRILLA_POA_GATEWAY_CLIENT_ID`, `CYBRILLA_POA_GATEWAY_CLIENT_SECRET`, `CYBRILLA_POA_GATEWAY_GRANT_TYPE`
- **Cloudflare R2:** `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_ENDPOINT`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_PUBLIC_URL`

Set `FINTECH_PRIMITIVES_TARGET`, `DOMAIN`, `BASE_URL`, and `POA_BASE_URL` in `.env`; these settings are required at startup. `NODE_ENV` controls the Node runtime environment, while `FINTECH_PRIMITIVES_TARGET` labels the provider environment. URLs are read directly from configuration, so changing either environment label does not switch endpoints. The template uses sandbox provider URLs; configure your live provider URLs and public server origin before production deployment. Existing process environment variables take precedence over `.env`.

## URL surface

Registered in `src/app.ts`:

- `/api/v1/*` — application API (public + JWT-protected routers)
- `/webhooks/v1/*` — inbound webhooks (mandate, purchase, purchaseplan, redemptions, payment)
- `/postback/v1/*` — inbound postbacks (mandate, purchase)

`src/router/index.ts` mounts per-domain routers (users, investor, bank-accounts, mutual-funds, holdings, transactions, mandate, addresses, goals, memory, contacts, cart, otp, master-data, preverification, authorisation).

## Project layout

```
src/
  app.ts                Express bootstrap (middleware, routers, webhooks, DB init)
  constants.ts          Shared constants (collection names, error/status enums, TTLs)
  constants/            Domain constants (fintech-primitives, funds, profile, cart)
  controller/           Route handlers per domain
  logic/                Business logic (mandate/purchase/payment/redemption/purchaseplan orchestration)
  middleware/           Express middleware (auth guards, etc.)
  models/               Mongoose schemas
    investormasters/    Investor / KYC / bank / nominee sub-models
    transactionmasters/ Purchases, plans (SIP), redemptions, consents
    amcmaster.ts, mutualfundsmaster.ts, mandate.ts, media.ts, memory.ts,
    profile.ts, users.ts, webhooksevent.ts, webhooksnotification.ts, ...
  plugin/               Reusable plugins (paginate config, etc.)
  postbacks/            Postback endpoints (mandate, purchase)
  preload/              AMC / fund data preloaders
  router/               Route → controller wiring
  scripts/              One-off / maintenance scripts
  types/                Shared TS types
  utils/                DB, passport, error handler, axios wrappers, misc helpers
  validators/           Zod request validators
  webhooks/             FP webhook receivers (mandate, purchase, purchaseplan, redemptions, payment)
  worker/               BullMQ workers (goal-worker, sip-worker, consent-expiry, media-cleanup)
server.js               Legacy entry (see note below)
```

> Note: `src/app.ts` is the live entrypoint (invoked by `nodemon.json` and the build script). `server.js` at the repo root is a large legacy file no longer wired into the dev or build flow.

## Third-party integrations

- **Fintech Primitives (Cybrilla)** — mutual-funds order management, folios, mandates, purchases, redemptions. Base URL and endpoints in `src/constants/fintech-primitives.ts`. Tokens are cached in Redis under `fintech-primitives-third-party-token-obj`.
- **Cybrilla POA gateway** — power-of-attorney flows (`cybrilla-poa-fp-token-obj`).
- **Cloudflare R2** — object storage via the S3-compatible AWS SDK for media (KYC docs, uploads).
- **Resend** — transactional email delivery for email OTPs.
- **Fast2SMS** — phone OTP delivery (falls back to log-only when `SMS_LOG_ONLY=true`, useful in dev).

## Webhooks & tunneling

Webhook receivers live under `/webhooks/v1/*`. To expose your local server to the internet for FP callbacks during development:

**webhook.site CLI**

```bash
npm install -g @webhooksite/cli
whcli forward --token YOUR_UNIQUE_ID --target http://localhost:3000/webhooks/v1/mandate
```

**ngrok**

```bash
npm install -g ngrok
ngrok config add-authtoken YOUR_AUTH_TOKEN_HERE
ngrok http 3000
```

Register the public URL as the webhook target in the Fintech Primitives dashboard.

## Background workers

BullMQ workers under `src/worker/` handle deferred / scheduled jobs:

- `sip-worker.ts` — SIP order scheduling
- `goal-worker.ts` — goal-related recomputation
- `consent-expiry.ts` — expiring transaction consents
- `media-cleanup.ts` — orphaned media / R2 cleanup
- `worker.ts` — worker bootstrapper

Redis must be reachable for workers and queues to run.

## Logging

- `morgan("short")` in the request pipeline
- Winston writes to `error.log` and `info.log` at repo root

## Building for production

```bash
yarn build                    # → dist/server.js (esbuild bundle, external deps)
NODE_ENV=production node dist/server.js
```

Dependencies are marked `--packages=external`, so `node_modules` must be present at runtime.

## Investment amount validation

Single, batch, and cart purchases validate amounts against the fund master before
calling Fintech Primitives. Lumpsum uses the initial-purchase thresholds; SIP uses
the threshold matching its frequency. Minimum and maximum are inclusive. Missing
or invalid limits block the purchase. Cart and bundle allocations are all checked
before submitting any constituent.

Validation errors use HTTP 400 and the existing response shape:

```json
{ "status": "fail", "message": "Fund name: minimum investment amount is ₹500" }
```

Provider validation messages follow the same error contract. Unexpected errors
retain the existing internal-error handling. Fund responses keep `amountMin` and
`amountMax` as numbers, or `null` when unavailable. No database migration is needed.

Run `npm run test:investment-amount` for boundary, SIP frequency, cart preflight,
and provider error regression checks. These tests isolate database/auth services
and use a local HTTP provider fixture; they never submit real orders.
