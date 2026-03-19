import constants from "../constants"
import dotenv from 'dotenv';
dotenv.config({ quiet: true });

const FINTECH_PRIMITIVES_TARGET = constants.DEVELOPMENT

const SANDBOX_URL = "https://s.finprim.com"
const PRODUCTION_URL = "https://api.fintechprimitives.com"
const POA_SANDBOX_URL = "https://api.sandbox.cybrilla.com"

const BASE_URL = FINTECH_PRIMITIVES_TARGET === constants.DEVELOPMENT ? SANDBOX_URL : PRODUCTION_URL
const POA_BASE_URL = FINTECH_PRIMITIVES_TARGET === constants.DEVELOPMENT ? POA_SANDBOX_URL : ""

const REDIS_CACHE_KEYS = {
	TOKEN_OBJ_KEY: "fintech-primitives-third-party-token-obj",
	POA_TOKEN_OBJ: "cybrilla-poa-fp-token-obj",
	COUNTRIES: "countries-list",
}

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

	CREATE_PATCH_REDEMPTION_ORDER: `/${ENDPOINT_VERSION}/mf_redemptions`,

	CREATE_PATCH_PURCHASE_PLAN_SIP: `/${ENDPOINT_VERSION}/mf_purchase_plans`,
	GET_PURCHASE_PLAN_SIP: (id: string) => `/${ENDPOINT_VERSION}/mf_purchase_plans/${id}`,

	CREATE_INVESTOR_PROFILE: `/${ENDPOINT_VERSION}/investor_profiles`,
	UPDATE_INVESTOR_PROFILE: (id: string) => `/${ENDPOINT_VERSION}/investor_profiles/${id}`,

	CREATE_BANK_ACCOUNT: `/${ENDPOINT_VERSION}/bank_accounts`,
	UPDATE_BANK_ACCOUNT: (id: string) => `/${ENDPOINT_VERSION}/bank_accounts/${id}`,
    
	CREATE_ADDRESS: `/${ENDPOINT_VERSION}/addresses`,
	UPDATE_ADDRESS: (id: string) => `/${ENDPOINT_VERSION}/addresses/${id}`,

	CREATE_PHONE_NUMBER: `/${ENDPOINT_VERSION}/phone_numbers`,
	UPDATE_PHONE_NUMBER: (id: string) => `/${ENDPOINT_VERSION}/phone_numbers/${id}`,

	CREATE_EMAIL_ADDRESS: `/${ENDPOINT_VERSION}/email_addresses`,
	UPDATE_EMAIL_ADDRESS: (id: string) => `/${ENDPOINT_VERSION}/email_addresses/${id}`,

	CREATE_DEMAT_ACCOUNT: `/${ENDPOINT_VERSION}/demat_accounts`,
	UPDATE_DEMAT_ACCOUNT: (id: string) => `/${ENDPOINT_VERSION}/demat_accounts/${id}`,

	GET_MF_INVESTMENT_ACCOUNT_BY_ID: (mfInvestmentId: string) => `/${ENDPOINT_VERSION}/mf_investment_accounts${mfInvestmentId}`,
	CREATE_MF_INVESTMENT_ACCOUNT: `/${ENDPOINT_VERSION}/mf_investment_accounts`,
	UPDATE_MF_INVESTMENT_ACCOUNT: (id: string) => `/${ENDPOINT_VERSION}/mf_investment_accounts/${id}`,

	// Mandate API endpoints
	CREATE_MANDATE: `/api/pg/mandates`,
	AUTHORIZE_MANDATE:  '/api/pg/payments/emandate/auth',
	GET_MANDATE: (id: string) => `/api/pg/mandates/${id}`,
	GET_ALL_MANDATES: `/api/pg/mandates`,
	CANCEL_MANDATE: (id: string) => `/api/pg/mandates/${id}/cancel`
}

const POA_ENDPOINTS = {
	PRE_VERIFICATION: "/poa/pre_verifications"
}

export default { BASE_URL, REDIS_CACHE_KEYS, ENDPOINTS, POA_BASE_URL, POA_ENDPOINTS, FUND_BASKET }