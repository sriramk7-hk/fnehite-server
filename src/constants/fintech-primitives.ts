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
	POA_TOKEN_OBJ: "cybrilla-poa-fp-token-obj"
}

const ENDPOINTS = {
	POST_TENANT_TOKEN_GENERATION: `/v2/auth/${process.env.FINTECH_PRIMITIVES_TENANT_ID}/token`,
	POA_TOKEN_GENERATION: "/v2/auth/cybrillarta/token",
	GET_STATES: "/api/onb/states"
}

export default { BASE_URL, REDIS_CACHE_KEYS, ENDPOINTS, POA_BASE_URL }