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
	GET_FUND_INFORMATION_V1: (isin: string) => `/api/oms/fund_schemes/${isin}`
}

const POA_ENDPOINTS = {
	PRE_VERIFICATION: "/pre-verification"
}

export default { BASE_URL, REDIS_CACHE_KEYS, ENDPOINTS, POA_BASE_URL, POA_ENDPOINTS, FUND_BASKET }