import constants from "../constants"
import dotenv from 'dotenv';
dotenv.config({ quiet: true });

const API_VERSION = "v1"
const API = "api"
const WEBHOOKS = "webhooks"
// Set false to bypass incoming FP webhook signature verification.
const VERIFY_WEBHOOK_SIGNATURE = false
const POST_BACK = "postback"

const API_BASE_URL = `/${API}/${API_VERSION}`
const WEBHOOKS_BASE_URL = `/${WEBHOOKS}/${API_VERSION}`
const POST_BACK_BASE_URL = `/${POST_BACK}/${API_VERSION}`
const FINTECH_PRIMITIVES_TARGET = constants.PRODUCTION

const SANDBOX_URL = "https://s.finprim.com"
const PRODUCTION_URL = "https://api.fintechprimitives.com"
const POA_SANDBOX_URL = "https://api.sandbox.cybrilla.com"

const BASE_URL = FINTECH_PRIMITIVES_TARGET === constants.DEVELOPMENT ? SANDBOX_URL : SANDBOX_URL
const POA_BASE_URL = FINTECH_PRIMITIVES_TARGET === constants.DEVELOPMENT ? POA_SANDBOX_URL : POA_SANDBOX_URL

const DOMAIN = FINTECH_PRIMITIVES_TARGET === constants.DEVELOPMENT ?
	"https://regretable-raina-undetectably.ngrok-free.dev" :
	"https://api.finhite.com"

const REDIS_CACHE_KEYS = {
	TOKEN_OBJ_KEY: "fintech-primitives-third-party-token-obj",
	POA_TOKEN_OBJ: "cybrilla-poa-fp-token-obj",
	COUNTRIES: "countries-list",
}

const INDIA_ANSI_CODE = "IN"
const INDIAN_ISD_CODE = "91"
const FUND_BASKET = "Fund Basket"

const ENDPOINT_VERSION = "v2"

const ENDPOINTS = {
	POST_TENANT_TOKEN_GENERATION: `/${ENDPOINT_VERSION}/auth/${process.env.FINTECH_PRIMITIVES_TENANT_ID}/token`,
	POA_TOKEN_GENERATION: `/${ENDPOINT_VERSION}/auth/cybrillarta/token`,
	GET_STATES: "/api/onb/states",
	GET_COUNTRIES: "/api/onb/countries",
	GET_AMC_INFORMATION: `/api/oms/amcs`,

	GET_PINCODE_INFORMATION: (pincode: string) => `/api/onb/pincodes/${pincode}`,
	GET_IFSC_INFORMATION: (ifsc: string) => `/api/onb/ifsc_codes/${ifsc}`,
	GET_FUND_INFORMATION: (isin: string) => `/${ENDPOINT_VERSION}/mf_scheme_plans/cybrillapoa/${isin}?expand=mf_scheme,mf_fund`,
	GET_FUND_INFORMATION_V1: (isin: string) => `/api/oms/fund_schemes/${isin}`,
	CREATE_PATCH_MF_ORDER: `/${ENDPOINT_VERSION}/mf_purchases`,
	GET_MF_ORDER: (id: string) => `/${ENDPOINT_VERSION}/mf_purchases/${id}`,
	RETRY_MF_PURCHASE: (id: string) => `/${ENDPOINT_VERSION}/mf_purchases/${id}/retry`,
	CREATE_PATCH_BATCH_MF_ORDER: `${ENDPOINT_VERSION}/mf_purchases/batch`,
	CREATE_PATCH_RELATED_PARTIES: `${ENDPOINT_VERSION}/related_parties`,
	GET_RELATED_PARTY_BY_ID: (id: string) => `/${ENDPOINT_VERSION}/related_parties/${id}`,
	LIST_RELATED_PARTIES: `/${ENDPOINT_VERSION}/related_parties`,
	CREATE_PATCH_REDEMPTION_ORDER: `/${ENDPOINT_VERSION}/mf_redemptions`,

	CREATE_PATCH_PURCHASE_PLAN_SIP: `/${ENDPOINT_VERSION}/mf_purchase_plans`,
	CREATE_BATCH_PATCH_PURCHASE_PLAN_SIP: `/${ENDPOINT_VERSION}/mf_purchase_plans/batch`,
	GET_PURCHASE_PLAN_SIP: (id: string) => `/${ENDPOINT_VERSION}/mf_purchase_plans/${id}`,
	CANCEL_PURCHASE_PLAN_SIP: `/${ENDPOINT_VERSION}/mf_purchase_plans/cancel`,
	GENERATE_SIP_INSTALLMENT: `${ENDPOINT_VERSION}/mf_purchases`,

	CREATE_INVESTOR_PROFILE: `/${ENDPOINT_VERSION}/investor_profiles`,
	UPDATE_INVESTOR_PROFILE: `/${ENDPOINT_VERSION}/investor_profiles`,

	CREATE_BANK_ACCOUNT: `/${ENDPOINT_VERSION}/bank_accounts`,
	UPDATE_BANK_ACCOUNT: `/${ENDPOINT_VERSION}/bank_accounts`,

	CREATE_ADDRESS: `/${ENDPOINT_VERSION}/addresses`,
	UPDATE_ADDRESS: `/${ENDPOINT_VERSION}/addresses`,

	CREATE_PHONE_NUMBER: `/${ENDPOINT_VERSION}/phone_numbers`,
	UPDATE_PHONE_NUMBER: `/${ENDPOINT_VERSION}/phone_numbers`,

	CREATE_EMAIL_ADDRESS: `/${ENDPOINT_VERSION}/email_addresses`,
	UPDATE_EMAIL_ADDRESS: `/${ENDPOINT_VERSION}/email_addresses`,

	CREATE_DEMAT_ACCOUNT: `/${ENDPOINT_VERSION}/demat_accounts`,
	UPDATE_DEMAT_ACCOUNT: `/${ENDPOINT_VERSION}/demat_accounts`,

	GET_MF_INVESTMENT_ACCOUNT_BY_ID: (mfInvestmentId: string) => `/${ENDPOINT_VERSION}/mf_investment_accounts${mfInvestmentId}`,
	CREATE_PATCH_MF_INVESTMENT_ACCOUNT: `/${ENDPOINT_VERSION}/mf_investment_accounts`,

	// Mandate API endpoints
	CREATE_MANDATE: `/api/pg/mandates`,
	AUTHORIZE_MANDATE: '/api/pg/payments/emandate/auth',
	GET_MANDATE: (id: string) => `/api/pg/mandates/${id}`,
	GET_ALL_MANDATES: `/api/pg/mandates`,
	CANCEL_MANDATE: (id: string) => `/api/pg/mandates/${id}/cancel`,

	// Webhooks endpoints
	GET_ALL_NOTIFICATION_WEBHOOKS: `/${ENDPOINT_VERSION}/notification_webhooks`,
	CREATE_NOTIFICATION_WEBHOOK: `/${ENDPOINT_VERSION}/notification_webhooks`,
	UPDATE_NOTIFICATION_WEBHOOK: (id: string) => `/${ENDPOINT_VERSION}/notification_webhooks/${id}`,

	CREATE_PAYMENT: '/api/pg/payments/netbanking',
	CREATE_UPI_AUTO_PAY: '/api/pg/payments/nach',
	INVESTMENT_ACCOUNT_WISE_RETURNS: `/${ENDPOINT_VERSION}/transactions/reports/investment_account_wise_returns`,
	SCHEME_WISE_RETURNS: `/${ENDPOINT_VERSION}/transactions/reports/scheme_wise_returns`,
	FUND_SCHEME_CATEGORY_WISE_AUM_SUMMARY: `/${ENDPOINT_VERSION}/transactions/reports/fund_scheme_category_wise_aum_summary`

}

const POA_ENDPOINTS = {
	PRE_VERIFICATION: "/poa/pre_verifications"
}

const POST_BACK_URLS = {
	MANDATE_SUCCESS: `${DOMAIN}${POST_BACK_BASE_URL}/mandate/success`,
	PURCHASE_SUCCESS: `${DOMAIN}${POST_BACK_BASE_URL}/purchase/success`
}

// ACTUAL ROUTER DEFINITION ARE CONFIGURED IN WEBHOOKS INDEX FILE
const WEBHOOKS_URLS = {
	MANDATE: `${DOMAIN}${WEBHOOKS_BASE_URL}/mandate`,
	PURCHASE: `${DOMAIN}${WEBHOOKS_BASE_URL}/purchase`,
	PAYMENT: `${DOMAIN}${WEBHOOKS_BASE_URL}/payment`,
	REDEMPTION: `${DOMAIN}${WEBHOOKS_BASE_URL}/redemption`,
	PURCHASE_PLAN: `${DOMAIN}${WEBHOOKS_BASE_URL}/purchaseplan`
}

const MANDATE_THIRD_PARTY_PROVIDER = "CYBRILLAPOA"
const ENABLED = "enabled"
const DISABLED = "disabled"

export default { VERIFY_WEBHOOK_SIGNATURE, BASE_URL, ENABLED, DISABLED, REDIS_CACHE_KEYS, INDIA_ANSI_CODE, INDIAN_ISD_CODE, POST_BACK_BASE_URL, ENDPOINTS, POA_BASE_URL, POA_ENDPOINTS, FUND_BASKET, MANDATE_THIRD_PARTY_PROVIDER, POST_BACK_URLS, WEBHOOKS_URLS, API_BASE_URL, WEBHOOKS_BASE_URL, }