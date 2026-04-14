"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var dotenv2 = __toESM(require("dotenv"));
var import_express4 = __toESM(require("express"));
var import_http = __toESM(require("http"));
var import_body_parser = __toESM(require("body-parser"));
var import_cookie_parser = __toESM(require("cookie-parser"));
var import_cors = __toESM(require("cors"));
var import_compression = __toESM(require("compression"));

// src/utils/db.ts
var import_mongoose = __toESM(require("mongoose"));
var dbs = {
  mongo: true
};
var init = async (cb) => {
  const MONGO_HOST = process.env.MONGO_HOST;
  const MONGO_PORT = process.env.MONGO_PORT;
  const MONGO_DB = process.env.MONGO_DB;
  const MONGO_URL = `mongodb://${MONGO_HOST}:${MONGO_PORT}/${MONGO_DB}`;
  const options = {
    serverSelectionTimeoutMS: 5e3
  };
  try {
    await import_mongoose.default.connect(MONGO_URL, options);
    process.nextTick(() => {
      cb();
    });
  } catch (err) {
    process.nextTick(() => {
      cb(err);
    });
  }
};
var getInstance = () => import_mongoose.default;
var getObjectId = (id) => {
  return new import_mongoose.default.Types.ObjectId(id);
};
var close = () => {
  if (dbs.mongo) import_mongoose.default.connection.close();
};
var db_default = {
  init,
  getInstance,
  getObjectId,
  close
};

// src/router/index.ts
var import_express = __toESM(require("express"));

// src/enums/status.ts
var USER_MEMBER_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  SUSPENDED: "SUSPENDED"
};
var MEDIA_STATUS = {
  PENDING: "PENDING",
  READY: "READY",
  FAILED: "FAILED",
  DELETED: "DELETED"
};

// src/models/users.ts
var import_mongoose_paginate_v26 = __toESM(require("mongoose-paginate-v2"));
var import_zod4 = require("zod");

// src/middleware/zod-validate.ts
var import_zod2 = require("zod");
var import_http_status2 = __toESM(require("http-status"));

// src/constants.ts
var DEVELOPMENT = "development";
var PRODUCTION = "production";
var FAIL = "fail";
var ERROR = "error";
var SUCCESS = "success";
var REFERSH_TOKEN = "REFERSH_TOKEN";
var SEVEN_DAYS_MILLISECONDS = 6048e5;
var COOKIES_SECURE = false;
var RELATIONAL_DB_NAMES = {
  USERS: "users",
  PROFILES: "profiles",
  MEMBERS: "members",
  FUNDS: "mutualfund",
  INVESTOR_PROFILE: "investorprofile",
  TRANSACTIONS: "transactions",
  PAYMENTS: "payments",
  BANK_ACCOUNTS: "bankaccount",
  VERIFICATION_TRANSACTIONS: "verificationtransactions",
  AMCS: "amc",
  ORDERS: "order",
  MANDATES: "mandates",
  HOLDINGS: "holdings",
  GOALS: "goals",
  WEBHOOKS_NOTIFICATIONS: "webhooksnotifications",
  WEBHOOKS_EVENTS: "webhooksevents",
  INVESTMENT_ACCOUNT: "investmentaccount",
  MEDIA: "media",
  MEMORIES: "memories",
  RELATED_PARTIES: "relatedparties"
};
var ERROR_TYPES = {
  OPERATIONAL_ERROR: "OPERATIONAL ERROR",
  PROGRAMMING_ERROR: "PROGRAMMING ERROR",
  SERVER_ERROR: "SERVER ERROR"
};
var REDIS_CACHE_KEY_HEADER = {
  REQUEST_CACHE: "redis-request-cache:",
  MUTUAL_FUNDS_ANALYTICS_DATA: "mutual-funds-analytics-isin-",
  AUM_BY_SCHEME: "aum-by-scheme",
  SCHEME_WISE_RETURNS: "scheme-wise-returns",
  INVESTMENT_ACCOUNT_WISE_RETURNS: "investment-account-wise-returns"
};
var REDIS_TIME_DURATIONS = {
  ONE_MINUTE: 60,
  FIVE_MINUTES: 300,
  TEN_MINUTES: 600,
  THIRTY_MINUTES: 1800,
  ONE_HOUR: 3600,
  SIX_HOURS: 21600,
  TWELVE_HOURS: 43200,
  ONE_DAY: 86400,
  SEVEN_DAYS: 604800,
  FIFTEEN_DAYS: 1296e3,
  THIRTY_DAYS: 2592e3
};
var constants_default = { REDIS_TIME_DURATIONS, FAIL, ERROR, SUCCESS, PRODUCTION, REDIS_CACHE_KEY_HEADER, RELATIONAL_DB_NAMES, DEVELOPMENT, REFERSH_TOKEN, COOKIES_SECURE, SEVEN_DAYS_MILLISECONDS, ERROR_TYPES };

// src/middleware/zod-validate.ts
var import_zod3 = __toESM(require("zod"));

// src/utils/error-handler.ts
var import_http_status = __toESM(require("http-status"));

// src/utils/logger.ts
var winston = __toESM(require("winston"));
var logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "info.log" })
  ]
});

// src/utils/error-handler.ts
var import_zod = __toESM(require("zod"));
var CatchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
var AppError = class extends Error {
  statusCode;
  status;
  isOperational;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? constants_default.FAIL : constants_default.ERROR;
    this.isOperational = `${statusCode}`.startsWith("4") ? true : false;
    Error.captureStackTrace(this, this.constructor);
  }
};
var GlobalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || import_http_status.default.INTERNAL_SERVER_ERROR;
  err.status = err.status || "error";
  if (err.isOperational) {
    logger.error(`${constants_default.ERROR_TYPES.OPERATIONAL_ERROR} - ${err.message}`);
    return res.status(err.statusCode).send({ status: err.status, message: err.message });
  }
  logger.error(`${constants_default.ERROR_TYPES.PROGRAMMING_ERROR} - ${err.stack}`);
  if (process.env.NODE_ENV === constants_default.DEVELOPMENT) {
    return res.status(import_http_status.default.INTERNAL_SERVER_ERROR).send({ status: constants_default.ERROR, message: err.message, error: err, stack: err.stack });
  }
  return res.status(import_http_status.default.INTERNAL_SERVER_ERROR).send({ status: constants_default.ERROR, message: "Internal Error. Try Again some time later" });
};
function getFirstZodError(err) {
  const issue = err.issues[0];
  return issue?.message ?? "Validation error";
}

// src/middleware/zod-validate.ts
var validate = (schema) => async (req, res, next) => {
  try {
    console.log("Request Body:", req.body);
    const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });
    if (!result.success) {
      return res.status(import_http_status2.default.BAD_REQUEST).json({ status: constants_default.ERROR, message: getFirstZodError(result.error), error: "Validation Error" });
    }
    return next();
  } catch (error) {
    if (error instanceof import_zod2.ZodError) {
      return res.status(import_http_status2.default.BAD_REQUEST).json({ status: constants_default.ERROR, message: error.issues });
    }
    return res.status(import_http_status2.default.INTERNAL_SERVER_ERROR).json({ status: constants_default.ERROR, message: "Internal Server Error" });
  }
};
var zod_validate_default = validate;
var PASSWORD_VALIDATION = import_zod3.default.string().min(8, "Password must be at least 8 characters.").max(100).refine(
  (password) => /[A-Z]/.test(password),
  "Password must contain at least one uppercase letter."
);

// src/enums/investormasters.ts
var INVESTOR_TYPE = "individual";
var DEFAULT_ISD = "91";
var INVESTOR_HOLDING_TYPE = {
  SINGLE: "single"
};
var TAX_STATUS = {
  RESIDENT_INDIVIDUAL: "resident_individual",
  NRI: "nri",
  RESIDENT_MINOR: "resident_minor",
  NRI_MINOR: "non_resident_minor_nro"
};
var GENDER = {
  MALE: "male",
  FEMALE: "female",
  TRANSGENDER: "transgender"
};
var OCCUPATION = {
  BUSINESS: "business",
  PROFESSIONAL: "professional",
  RETIRED: "retired",
  HOUSE_WIFE: "house_wife",
  STUDENT: "student",
  PUBLIC_SECTOR_SERVICE: "public_sector_service",
  PRIVATE_SECTOR_SERVICE: "private_sector_service",
  GOVERNMENT_SERVICE: "government_service",
  AGRICULTURE: "agriculture",
  OTHERS: "others",
  DOCTOR: "doctor",
  FOREX_DEALER: "forex_dealer",
  SERVICE: "service"
};
var WEALTH_SOURCE = {
  SALARY: "salary",
  BUSINESS: "business",
  GIFT: "gift",
  ANCESTRAL_PROPERTY: "ancestral_property",
  RENTAL_INCOME: "rental_income",
  PRIZE_MONEY: "prize_money",
  ROYALTY: "royalty",
  OTHERS: "others"
};
var INCOME_SLAB = {
  UPTO_1_LAKH: "upto_1lakh",
  ABOVE_1_LAKH_UPTO_5_LAKH: "above_1lakh_upto_5lakh",
  ABOVE_5_LAKH_UPTO_10_LAKH: "above_5lakh_upto_10lakh",
  ABOVE_10_LAKH_UPTO_25_LAKH: "above_10lakh_upto_25lakh",
  ABOVE_25_LAKH_UPTO_1_CR: "above_25lakh_upto_1cr",
  ABOVE_1_CR: "above_1cr"
};
var POLITICALLY_EXPOSED = {
  PEP_EXPOSED: "pep_exposed",
  PEP_RELATED: "pep_related",
  NOT_APPLICABLE: "not_applicable"
};
var TYPE_OF_BANK_ACCOUNT = {
  SAVINGS: "savings",
  CURRENT: "current",
  NRE: "nre",
  NRO: "nro",
  FCNR: "fcnr"
};
var BELONGS_TO = {
  SELF: "self",
  SPOUSE: "spouse",
  DEPENDENT_CHILDREN: "dependent_children",
  DEPENDENT_SIBLINGS: "dependent_siblings",
  DEPENDENT_PARENTS: "dependent_parents",
  GUARDIAN: "guardian",
  PMS: "pms",
  CUSTODIAN: "custodian",
  POA: "poa"
};
var NATURE_OF_ADDRESS = {
  RESIDENTIAL: "residential",
  BUSINESS: "business_location",
  REGISTERED_OFFICE: "registered_office"
};
var EMPLOYMENT_STATUS = {
  EMPLOYED: "employed",
  NOT_EMPLOYED: "not_employed"
};
var RELATIONSHIP = {
  MOTHER: "mother",
  COURT_APPOINTED_LEGAL_GUARDIAN: "court_appointed_legal_guardian",
  AUNT: "aunt",
  BROTHER_IN_LAW: "brother_in_law",
  BROTHER: "brother",
  DAUGHTER: "daughter",
  DAUGHTER_IN_LAW: "daughter_in_law",
  FATHER_IN_LAW: "father_in_law",
  GRAND_DAUGHTER: "grand_daughter",
  GRAND_FATHER: "grand_father",
  GRAND_MOTHER: "grand_mother",
  GRAND_SON: "grand_son",
  MOTHER_IN_LAW: "mother_in_law",
  NEPHEW: "nephew",
  NIECE: "niece",
  SISTER: "sister",
  SISTER_IN_LAW: "sister_in_law",
  SON: "son",
  SON_IN_LAW: "son_in_law",
  SPOUSE: "spouse",
  UNCLE: "uncle",
  OTHERS: "others"
};
var INVESTING_EXPERIENCE = {
  BEGINNER: "beginner",
  INTERMEDIATE: "intermediate",
  ADVANCED: "advanced"
};
var RISK_TOLERANCE = {
  VERY_LARGE: "very_large",
  LARGE: "large",
  MEDIUM: "medium",
  SMALL: "small",
  VERY_SMALL: "very_small"
};
var INVESTING_TIME_LINE = {
  UPTO_1_YEAR: "upto_1_year",
  UPTO_3_YEAR: "upto_3_year",
  UPTO_5_YEAR: "upto_5_year",
  UPTO_10_YEAR: "upto_10_year",
  ABOVE_10_YEAR: "above_10_year"
};
var GOAL_STATUS = {
  ACTIVE: "active",
  ACHIEVED: "achieved",
  CANCELLED: "cancelled",
  PAUSED: "paused"
};
var GOAL_CATEGORIES = {
  EDUCATION: "education",
  VEHICLE: "vehicle",
  HOME: "home",
  GADGETS: "gadgets",
  VACATION: "vacation",
  OTHER: "other"
};
var REPORT_TYPE = {
  MF_INVESTMENT_ACCOUNT_WISE_RETURNS: "mf_investment_account_wise_returns",
  SCHEME_WISE_RETURNS: "scheme_wise_returns",
  FUND_SCHEME_WISE_AUM: "fund_scheme_wise_aum"
};

// src/utils/axios.ts
var import_axios = __toESM(require("axios"));

// src/utils/redis.ts
var import_redis = require("redis");
var redisClient = (0, import_redis.createClient)({
  url: process.env.REDIS_URL || "redis://localhost:6379"
});
redisClient.on("error", (err) => logger.error("Redis Client Error", err));
var redis_default = redisClient;

// src/constants/fintech-primitives.ts
var import_dotenv = __toESM(require("dotenv"));
import_dotenv.default.config({ quiet: true });
var API_VERSION = "v1";
var API = "api";
var WEBHOOKS = "webhooks";
var POST_BACK = "postback";
var API_BASE_URL = `/${API}/${API_VERSION}`;
var WEBHOOKS_BASE_URL = `/${WEBHOOKS}/${API_VERSION}`;
var POST_BACK_BASE_URL = `/${POST_BACK}/${API_VERSION}`;
var FINTECH_PRIMITIVES_TARGET = constants_default.PRODUCTION;
var SANDBOX_URL = "https://s.finprim.com";
var PRODUCTION_URL = "https://api.fintechprimitives.com";
var POA_SANDBOX_URL = "https://api.sandbox.cybrilla.com";
var BASE_URL = FINTECH_PRIMITIVES_TARGET === constants_default.DEVELOPMENT ? SANDBOX_URL : PRODUCTION_URL;
var POA_BASE_URL = FINTECH_PRIMITIVES_TARGET === constants_default.DEVELOPMENT ? POA_SANDBOX_URL : "";
var DOMAIN = FINTECH_PRIMITIVES_TARGET === constants_default.DEVELOPMENT ? "https://regretable-raina-undetectably.ngrok-free.dev" : "https://api.finhite.com";
var REDIS_CACHE_KEYS = {
  TOKEN_OBJ_KEY: "fintech-primitives-third-party-token-obj",
  POA_TOKEN_OBJ: "cybrilla-poa-fp-token-obj",
  COUNTRIES: "countries-list"
};
var INDIA_ANSI_CODE = "IN";
var INDIAN_ISD_CODE = "91";
var FUND_BASKET = "Fund Basket";
var ENDPOINT_VERSION = "v2";
var ENDPOINTS = {
  POST_TENANT_TOKEN_GENERATION: `/${ENDPOINT_VERSION}/auth/${process.env.FINTECH_PRIMITIVES_TENANT_ID}/token`,
  POA_TOKEN_GENERATION: `/${ENDPOINT_VERSION}/auth/cybrillarta/token`,
  GET_STATES: "/api/onb/states",
  GET_COUNTRIES: "/api/onb/countries",
  GET_AMC_INFORMATION: `/api/oms/amcs`,
  GET_PINCODE_INFORMATION: (pincode) => `/api/onb/pincodes/${pincode}`,
  GET_IFSC_INFORMATION: (ifsc) => `/api/onb/ifsc_codes/${ifsc}`,
  GET_FUND_INFORMATION: (isin) => `/${ENDPOINT_VERSION}/mf_scheme_plans/cybrillapoa/${isin}?expand=mf_scheme,mf_fund`,
  GET_FUND_INFORMATION_V1: (isin) => `/api/oms/fund_schemes/${isin}`,
  CREATE_PATCH_MF_ORDER: `/${ENDPOINT_VERSION}/mf_purchases`,
  GET_MF_ORDER: (id) => `/${ENDPOINT_VERSION}/mf_purchases/${id}`,
  CREATE_PATCH_BATCH_MF_ORDER: `${ENDPOINT_VERSION}/mf_purchases/batch`,
  CREATE_PATCH_RELATED_PARTIES: `${ENDPOINT_VERSION}/related_parties`,
  CREATE_PATCH_REDEMPTION_ORDER: `/${ENDPOINT_VERSION}/mf_redemptions`,
  CREATE_PATCH_PURCHASE_PLAN_SIP: `/${ENDPOINT_VERSION}/mf_purchase_plans`,
  CREATE_BATCH_PATCH_PURCHASE_PLAN_SIP: `/${ENDPOINT_VERSION}/mf_purchase_plans/batch`,
  GET_PURCHASE_PLAN_SIP: (id) => `/${ENDPOINT_VERSION}/mf_purchase_plans/${id}`,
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
  GET_MF_INVESTMENT_ACCOUNT_BY_ID: (mfInvestmentId) => `/${ENDPOINT_VERSION}/mf_investment_accounts${mfInvestmentId}`,
  CREATE_PATCH_MF_INVESTMENT_ACCOUNT: `/${ENDPOINT_VERSION}/mf_investment_accounts`,
  // Mandate API endpoints
  CREATE_MANDATE: `/api/pg/mandates`,
  AUTHORIZE_MANDATE: "/api/pg/payments/emandate/auth",
  GET_MANDATE: (id) => `/api/pg/mandates/${id}`,
  GET_ALL_MANDATES: `/api/pg/mandates`,
  CANCEL_MANDATE: (id) => `/api/pg/mandates/${id}/cancel`,
  // Webhooks endpoints
  GET_ALL_NOTIFICATION_WEBHOOKS: `/${ENDPOINT_VERSION}/notification_webhooks`,
  CREATE_NOTIFICATION_WEBHOOK: `/${ENDPOINT_VERSION}/notification_webhooks`,
  UPDATE_NOTIFICATION_WEBHOOK: (id) => `/${ENDPOINT_VERSION}/notification_webhooks/${id}`,
  CREATE_PAYMENT: "/api/pg/payments/netbanking",
  CREATE_UPI_AUTO_PAY: "/api/pg/payments/nach",
  INVESTMENT_ACCOUNT_WISE_RETURNS: `/${ENDPOINT_VERSION}/transactions/reports/investment_account_wise_returns`,
  SCHEME_WISE_RETURNS: `/${ENDPOINT_VERSION}/transactions/reports/scheme_wise_returns`,
  FUND_SCHEME_CATEGORY_WISE_AUM_SUMMARY: `/${ENDPOINT_VERSION}/transactions/reports/fund_scheme_category_wise_aum_summary`
};
var POA_ENDPOINTS = {
  PRE_VERIFICATION: "/poa/pre_verifications"
};
var POST_BACK_URLS = {
  MANDATE_SUCCESS: `${DOMAIN}${POST_BACK_BASE_URL}/mandate/success`,
  PURCHASE_SUCCESS: `${DOMAIN}${POST_BACK_BASE_URL}/purchase/success`
};
var WEBHOOKS_URLS = {
  MANDATE: `${DOMAIN}${WEBHOOKS_BASE_URL}/mandate`,
  PURCHASE: `${DOMAIN}${WEBHOOKS_BASE_URL}/purchase`,
  PAYMENT: `${DOMAIN}${WEBHOOKS_BASE_URL}/payment`,
  REDEMPTION: `${DOMAIN}${WEBHOOKS_BASE_URL}/redemption`,
  PURCHASE_PLAN: `${DOMAIN}${WEBHOOKS_BASE_URL}/purchaseplan`
};
var MANDATE_THIRD_PARTY_PROVIDER = "CYBRILLAPOA";
var ENABLED = "enabled";
var DISABLED = "disabled";
var fintech_primitives_default = { BASE_URL, ENABLED, DISABLED, REDIS_CACHE_KEYS, INDIA_ANSI_CODE, INDIAN_ISD_CODE, POST_BACK_BASE_URL, ENDPOINTS, POA_BASE_URL, POA_ENDPOINTS, FUND_BASKET, MANDATE_THIRD_PARTY_PROVIDER, POST_BACK_URLS, WEBHOOKS_URLS, API_BASE_URL, WEBHOOKS_BASE_URL };

// src/utils/axios.ts
var FintechPrimitivesService = class {
  client;
  redis;
  TOKEN_OBJ_KEY = fintech_primitives_default.REDIS_CACHE_KEYS.TOKEN_OBJ_KEY;
  // The "Lock": stores the active refresh promise
  refreshTokenPromise = null;
  constructor() {
    this.client = import_axios.default.create({
      baseURL: fintech_primitives_default.BASE_URL,
      headers: { "x-tenant-id": process.env.FINTECH_PRIMITIVES_TENANT_ID, "Content-Type": "application/json" }
    });
    this.redis = redis_default;
    this.redis.connect().catch(logger.error);
    this.initializeInterceptors();
  }
  initializeInterceptors() {
    this.client.interceptors.request.use(
      async (config2) => {
        const tokenObj = await this.getValidToken();
        if (tokenObj && config2.headers) {
          config2.headers.Authorization = `${tokenObj.token_type} ${tokenObj.access_token}`;
        }
        return config2;
      },
      (error) => Promise.reject(error)
    );
  }
  async getValidToken() {
    const cachedToken = await this.redis.get(this.TOKEN_OBJ_KEY);
    if (cachedToken) return JSON.parse(cachedToken);
    if (this.refreshTokenPromise) {
      logger.info("Waiting for existing token refresh process...");
      return this.refreshTokenPromise;
    }
    this.refreshTokenPromise = (async () => {
      try {
        logger.info("Fetching new token from Third Party API...");
        const { data } = await import_axios.default.post(
          fintech_primitives_default.BASE_URL + fintech_primitives_default.ENDPOINTS.POST_TENANT_TOKEN_GENERATION,
          {
            client_id: process.env.FINTECH_PRIMITIVES_CLIENT_ID,
            client_secret: process.env.FINTECH_PRIMITIVES_CLIENT_SECRET,
            grant_type: process.env.FINTECH_PRIMITIVES_GRANT_TYPE
          },
          {
            headers: { "Content-Type": "application/x-www-form-urlencoded" }
          }
        );
        const tokenObj = data;
        await this.redis.set(this.TOKEN_OBJ_KEY, JSON.stringify(tokenObj), { EX: data.expires_in - 60 });
        return tokenObj;
      } catch (error) {
        logger.error("Token Refresh Failed:", error);
        return null;
      } finally {
        this.refreshTokenPromise = null;
      }
    })();
    return this.refreshTokenPromise;
  }
};
var CybrillaPOAGateWayService = class {
  client;
  redis;
  TOKEN_OBJ_KEY = fintech_primitives_default.REDIS_CACHE_KEYS.POA_TOKEN_OBJ;
  // The "Lock": stores the active refresh promise
  refreshTokenPromise = null;
  constructor() {
    this.client = import_axios.default.create({
      baseURL: fintech_primitives_default.POA_BASE_URL,
      headers: { "Content-Type": "application/json" }
    });
    this.redis = redis_default;
    this.redis.connect().catch(logger.error);
    this.initializeInterceptors();
  }
  initializeInterceptors() {
    this.client.interceptors.request.use(
      async (config2) => {
        const tokenObj = await this.getValidToken();
        console.log("[CybrillaPOA] TOKEN_OBJ", tokenObj);
        if (tokenObj && config2.headers) {
          config2.headers.Authorization = `${tokenObj.token_type} ${tokenObj.access_token}`;
        }
        return config2;
      },
      (error) => Promise.reject(error)
    );
  }
  async getValidToken() {
    const cachedToken = await this.redis.get(this.TOKEN_OBJ_KEY);
    if (cachedToken) return JSON.parse(cachedToken);
    if (this.refreshTokenPromise) {
      logger.info("[CybrillaPOA] Waiting for existing token refresh process...");
      return this.refreshTokenPromise;
    }
    this.refreshTokenPromise = (async () => {
      try {
        logger.info("[CybrillaPOA] Fetching new token from Third Party API...");
        const { data } = await import_axios.default.post(
          fintech_primitives_default.BASE_URL + fintech_primitives_default.ENDPOINTS.POA_TOKEN_GENERATION,
          {
            client_id: process.env.CYBRILLA_POA_GATEWAY_CLIENT_ID,
            client_secret: process.env.CYBRILLA_POA_GATEWAY_CLIENT_SECRET,
            grant_type: process.env.CYBRILLA_POA_GATEWAY_GRANT_TYPE
          },
          {
            headers: { "Content-Type": "application/x-www-form-urlencoded" }
          }
        );
        const tokenObj = data;
        await this.redis.set(this.TOKEN_OBJ_KEY, JSON.stringify(tokenObj), { EX: data.expires_in - 60 });
        return tokenObj;
      } catch (error) {
        logger.error("[CybrillaPOA] Token Refresh Failed:", error);
        return null;
      } finally {
        this.refreshTokenPromise = null;
      }
    })();
    return this.refreshTokenPromise;
  }
};
var FintechPrimitivesServiceClient = new FintechPrimitivesService().client;
var CybrillaPOAGateWayServiceClient = new CybrillaPOAGateWayService().client;

// src/utils/util.ts
var import_nanoid2 = require("nanoid");

// src/models/transactionmasters/ordermaster.ts
var import_mongoose_paginate_v2 = __toESM(require("mongoose-paginate-v2"));

// src/enums/transaction.ts
var SIP = "SIP";
var LUMPSUM = "LUMPSUM";
var PREMADE = "PREMADE";
var ORDER_TYPE = {
  SIP,
  LUMPSUM,
  PREMADE
};
var ORDER_STATUS = {
  UNDER_REVIEW: "under_review",
  PENDING: "pending",
  CONFIRMED: "confirmed",
  SUBMITTED: "submitted",
  SUCCESSFUL: "successful",
  FAILED: "failed",
  CANCELLED: "cancelled",
  REVERSED: "reversed"
};
var ORDER_STATUS_TEXT = {
  [ORDER_STATUS.UNDER_REVIEW]: "Under Review",
  [ORDER_STATUS.PENDING]: "Order Pending",
  [ORDER_STATUS.CONFIRMED]: "Confirmed",
  [ORDER_STATUS.SUBMITTED]: "Submitted",
  [ORDER_STATUS.SUCCESSFUL]: "Successful",
  [ORDER_STATUS.FAILED]: "Failed",
  [ORDER_STATUS.CANCELLED]: "Cancelled",
  [ORDER_STATUS.REVERSED]: "Reversed"
};
var TRANSACTION_TYPE = {
  BUY: "buy",
  SELL: "sell"
};
var TRANSACTION_PLAN_STATUS = {
  CREATED: "created",
  ACTIVE: "active",
  CANCELLED: "cancelled",
  COMPLETED: "completed",
  FAILED: "failed",
  REVIEW_COMPLETED: "review_completed",
  CONFIRMED: "confirmed",
  SUBMITTED: "submitted"
};
var TRANSACTION_PLAN_LABELS = {
  [TRANSACTION_PLAN_STATUS.CREATED]: "Created",
  [TRANSACTION_PLAN_STATUS.ACTIVE]: "Active",
  [TRANSACTION_PLAN_STATUS.CANCELLED]: "Cancelled",
  [TRANSACTION_PLAN_STATUS.COMPLETED]: "Completed",
  [TRANSACTION_PLAN_STATUS.FAILED]: "Failed",
  [TRANSACTION_PLAN_STATUS.REVIEW_COMPLETED]: "Review Completed",
  [TRANSACTION_PLAN_STATUS.CONFIRMED]: "Confirmed",
  [TRANSACTION_PLAN_STATUS.SUBMITTED]: "Submitted"
};
var TRANSACTION_STATUS = {
  PENDING: "pending",
  SUCCESS: "success",
  FAILED: "failed",
  CANCELLED: "cancelled"
};
var PAYMENT_METHODS = {
  ACH: "ACH",
  WIRE: "WIRE",
  MANDATE: "MANDATE",
  UPI: "UPI"
};
var PAYMENT_STATUS = {
  INITIATED: "initiated",
  SUCCESS: "success",
  FAILED: "failed",
  PENDING: "pending",
  APPROVED: "approved",
  SUBMITTED: "submitted"
};
var MANDATE_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  PENDING_AUTH: "pending_auth"
};
var MANDATE_MAX_LIMIT = 1e5;
var MANDATE_TYPE = {
  E_MANDATE: "E_MANDATE",
  UPI: "UPI"
};

// src/enums/funds.ts
var FUND_PACKAGE = {
  INDIVIDUAL: "individual",
  BUNDLE: "bundle"
};
var FUND_TYPE = {
  REGULAR: "regular",
  DIRECT: "direct"
};
var FUND_OPTION = {
  GROWTH: "growth",
  BONUS: "bonus",
  IDCW: "idcw",
  IDCW_DAILY: "idcw_daily",
  IDCW_WEEKLY: "idcw_weekly",
  IDCW_MONTHLY: "idcw_monthly",
  IDCW_FORT_NIGHT: "idcw_fortnightly",
  IDCW_QUATERLY: "idcw_quarterly",
  IDCW_HALF_YEARLY: "idcw_half_yearly",
  IDCW_ANNUAL: "idcw_annual",
  IDCW_FLEXI: "idcw_flexi"
};
var IDCW_OPTION = {
  REINVESTMENT: "reinvestment",
  PAYOUT: "payout"
};
var TRANSACTION_TYPE2 = {
  LUMPSUM: "lumpsum",
  WITHDRAWAL: "withdrawal",
  SIP: "sip"
};
var SIP_FREQUENCY = {
  DAILY: "daily",
  DAY_IN_A_WEEK: "day_in_a_week",
  FOUR_TIMES_A_MONTH: "four_times_a_month",
  DAY_IN_A_FORTNIGHT: "day_in_a_fortnight",
  TWICE_A_MONTH: "twice_a_month",
  MONTHLY: "monthly",
  QUARTERLY: "quarterly",
  HALF_YEARLY: "half_yearly",
  YEARLY: "yearly",
  SPORADIC: "sporadic"
};
var FUND_CATEGORY = {
  EQUITY: "equity",
  HYBRID: "hybrid",
  DEBT: "debt",
  LIQUID: "liquid",
  SOLUTION_ORIENTED: "solution_oriented",
  OTHER: "other"
};
var FUND_SUB_CATEGORY = {
  LARGE_CAP: "large_cap",
  MID_CAP: "mid_cap",
  SMALL_CAP: "small_cap",
  LARGE_AND_MID_CAP: "large_and_mid_cap",
  FLEXI_CAP: "flexi_cap",
  MULTI_CAP: "multi_cap",
  SECTORAL_THEMATIC: "sectoral_thematic",
  INDEX_PASSIVE: "index_passive",
  ELSS: "elss",
  MULTI_ASSET: "multi_asset",
  EQUITY_HYBRID: "equity_hybrid",
  INFRASTRUCTURE: "infrastructure",
  PSU: "psu"
};
var MUTUAL_FUNDS_ANALYTICS_TIMELINE = {
  FIVE_YEAR: "5_year",
  ONE_YEAR: "1_year",
  SIX_MONTH: "6_month",
  ONE_MONTH: "1_month",
  ONE_WEEK: "1_week"
};

// src/models/investormasters/goalmaster.ts
var mongoose2 = db_default.getInstance();
var ObjectId = mongoose2.Types.ObjectId;
var GoalMasterSchema = new mongoose2.Schema({
  investorId: { type: ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, index: true },
  goalName: { type: String, required: true },
  goalCategory: { type: String, required: true, enum: Object.values(GOAL_CATEGORIES) },
  goalStatus: { type: String, enum: Object.values(GOAL_STATUS), default: GOAL_STATUS.ACTIVE },
  targetAmount: { type: Number, required: true },
  currentAmount: { type: Number, default: 0 },
  targetDate: { type: Date, required: true },
  startDate: { type: Date },
  completionDate: { type: Date },
  cancelledDate: { type: Date },
  isOverdue: { type: Boolean, default: false },
  contributions: [
    {
      fundName: { type: String },
      amountContributed: { type: Number }
    }
  ]
}, { timestamps: true });
var goalMasterModel = mongoose2.model(constants_default.RELATIONAL_DB_NAMES.GOALS, GoalMasterSchema);
var createGoal = async (goalObj) => {
  return await goalMasterModel.create(goalObj);
};
var updateGoalById = async (id, updateObj) => {
  const idObj = db_default.getObjectId(id);
  return await goalMasterModel.findOneAndUpdate({ _id: idObj }, updateObj, { new: true });
};
var getGoalById = async (id) => {
  const idObj = db_default.getObjectId(id);
  return await goalMasterModel.findOne({ _id: idObj });
};
var getGoalsByInvestorId = async (investorId) => {
  const investorIdObj = db_default.getObjectId(investorId);
  return await goalMasterModel.find({ investorId: investorIdObj });
};
var getActiveGoalsByInvestorId = async (investorId) => {
  const investorIdObj = db_default.getObjectId(investorId);
  return await goalMasterModel.find({ investorId: investorIdObj, goalStatus: { $in: [GOAL_STATUS.ACTIVE] } });
};
var getAchievedGoalsByInvestorId = async (investorId) => {
  const investorIdObj = db_default.getObjectId(investorId);
  return await goalMasterModel.find({
    investorId: investorIdObj,
    goalStatus: { $in: [GOAL_STATUS.ACHIEVED, GOAL_STATUS.CANCELLED] }
  }).sort({ completionDate: -1, cancelledDate: -1 });
};
var increaseGoalCurrentAmount = async (goalId, amount) => {
  const goalIdObj = db_default.getObjectId(goalId);
  return await goalMasterModel.findOneAndUpdate({ _id: goalIdObj }, { $inc: { currentAmount: amount } }, { new: true });
};
var decreaseGoalCurrentAmount = async (goalId, amount) => {
  const goalIdObj = db_default.getObjectId(goalId);
  return await goalMasterModel.findOneAndUpdate({ _id: goalIdObj }, { $inc: { currentAmount: -amount } }, { new: true });
};
var getActiveGoalsPassingDeadline = async (date) => {
  return await goalMasterModel.find({
    goalStatus: GOAL_STATUS.ACTIVE,
    targetDate: { $lte: date }
  });
};

// src/constants/funds.ts
var FUND_SUB_CATEGORIES_NAME = {
  [FUND_SUB_CATEGORY.LARGE_CAP]: "Large Cap",
  [FUND_SUB_CATEGORY.MID_CAP]: "Mid Cap",
  [FUND_SUB_CATEGORY.SMALL_CAP]: "Small Cap",
  [FUND_SUB_CATEGORY.LARGE_AND_MID_CAP]: "Large & Mid Cap",
  [FUND_SUB_CATEGORY.EQUITY_HYBRID]: "Equity Hybrid",
  [FUND_SUB_CATEGORY.FLEXI_CAP]: "Flexi Cap",
  [FUND_SUB_CATEGORY.ELSS]: "ELSS",
  [FUND_SUB_CATEGORY.INDEX_PASSIVE]: "Index/Passive",
  [FUND_SUB_CATEGORY.INFRASTRUCTURE]: "Infrastructure",
  [FUND_SUB_CATEGORY.MULTI_ASSET]: "Multi Asset",
  [FUND_SUB_CATEGORY.MULTI_CAP]: "Multi Cap",
  [FUND_SUB_CATEGORY.SECTORAL_THEMATIC]: "Sectoral/Thematic",
  [FUND_SUB_CATEGORY.PSU]: "PSU"
};
var BUNDLE_ORDER_ID_PREFIX = "BUNDLE-ORD-";

// src/models/transactionmasters/ordermaster.ts
var mongoose3 = db_default.getInstance();
var ObjectId2 = mongoose3.Types.ObjectId;
var OrderSchema = new mongoose3.Schema({
  investorId: { type: ObjectId2, ref: constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
  orderType: { type: String, enum: Object.values(ORDER_TYPE) },
  bundleId: { type: ObjectId2, ref: constants_default.RELATIONAL_DB_NAMES.FUNDS, default: null },
  uniqueBundleOrderId: { type: String },
  totalAmount: { type: mongoose3.Schema.Types.Decimal128 },
  status: { type: String, enum: Object.values(ORDER_STATUS) },
  transactionPlanStatus: { type: String, enum: Object.values(TRANSACTION_PLAN_STATUS) },
  isLinkedToGoal: { type: Boolean, default: false },
  goalId: { type: ObjectId2, ref: constants_default.RELATIONAL_DB_NAMES.GOALS, default: null },
  isConsentUpdated: { type: Boolean, default: false },
  errorCode: { type: String, default: null },
  mfPurchasePlanReferenceId: { type: String },
  isSIPPlanOrder: { type: Boolean },
  sipPlanOrderId: { type: ObjectId2, ref: constants_default.RELATIONAL_DB_NAMES.ORDERS },
  sipDetails: {
    frequency: { type: String, enum: Object.values(SIP_FREQUENCY) },
    installmentDay: { type: Number },
    startDate: { type: Date },
    endDate: { type: Date },
    lastInstallmentDate: { type: Date },
    nextInstallmentDate: { type: Date },
    totalInstallments: { type: Number },
    filledInstallments: { type: Number },
    isActive: { type: Boolean },
    activationDate: { type: Date },
    mandateId: { type: ObjectId2, ref: constants_default.RELATIONAL_DB_NAMES.MANDATES }
    // Link to the authorized eNACH/UPI mandate
  },
  redemptionDetails: {
    requestedUnits: { type: mongoose3.Schema.Types.Decimal128 },
    requestedAmount: { type: mongoose3.Schema.Types.Decimal128 }
  },
  items: [{
    fundId: { type: ObjectId2, ref: constants_default.RELATIONAL_DB_NAMES.FUNDS },
    amount: { type: mongoose3.Schema.Types.Decimal128 },
    weightage: { type: mongoose3.Schema.Types.Decimal128 },
    unitsToRedeem: { type: mongoose3.Schema.Types.Decimal128 },
    amountToRedeem: { type: mongoose3.Schema.Types.Decimal128 }
  }],
  placedAt: { type: Date, default: Date.now }
}, { timestamps: true });
OrderSchema.plugin(import_mongoose_paginate_v2.default);
var OrderModel = mongoose3.model(constants_default.RELATIONAL_DB_NAMES.ORDERS, OrderSchema);
var ordermaster_default = OrderModel;
var POPULATE_FUND_WITH_AMC = {
  path: "items.fundId",
  populate: {
    path: "amcId",
    select: "name code image -_id"
  }
};
var createOrder = async (orderObj) => {
  return await OrderModel.create(orderObj);
};
var updateOrderById = async (id, updateObj) => {
  const idObj = db_default.getObjectId(id);
  return await OrderModel.findOneAndUpdate({ _id: idObj }, updateObj, { new: true });
};
var updateOrderByMfPurchasePlanId = async (id, updateObj) => {
  return await OrderModel.findOneAndUpdate({ mfPurchasePlanReferenceId: id }, updateObj, { new: true });
};
var getOrderById = async (id) => {
  const idObj = db_default.getObjectId(id);
  return await OrderModel.findOne({ _id: idObj });
};
var getActiveSIPOrders = async () => {
  return await OrderModel.find({ orderType: ORDER_TYPE.SIP, transactionPlanStatus: TRANSACTION_PLAN_STATUS.ACTIVE });
};
var getActiveSIPOrdersByMandateId = async (mandateId) => {
  const idObj = db_default.getObjectId(mandateId);
  return await OrderModel.find({
    "sipDetails.mandateId": idObj,
    transactionPlanStatus: { $in: [TRANSACTION_PLAN_STATUS.ACTIVE, TRANSACTION_PLAN_STATUS.CREATED] },
    orderType: ORDER_TYPE.SIP
  });
};
var getOrdersByGoalIds = async (ids) => {
  const idObjs = ids.map((id) => db_default.getObjectId(id));
  return await OrderModel.find({ goalId: { $in: idObjs } }).populate(POPULATE_FUND_WITH_AMC);
};
var updateOrdersByIds = async (ids, updateObj) => {
  const idObjs = ids.map((id) => db_default.getObjectId(id));
  return await OrderModel.updateMany({ _id: { $in: idObjs } }, updateObj);
};
var assignGoalToOrders = async (orderIds, goalId) => {
  const goalIdObj = db_default.getObjectId(goalId);
  let resolvedOrderIds = [];
  for (const id of orderIds) {
    if (id.startsWith(BUNDLE_ORDER_ID_PREFIX)) {
      const bundleOrders = await OrderModel.find({ uniqueBundleOrderId: id });
      resolvedOrderIds.push(...bundleOrders.map((o) => String(o._id)));
    } else {
      resolvedOrderIds.push(id);
    }
  }
  const orderIdObjs = resolvedOrderIds.map((id) => db_default.getObjectId(id));
  const orders = await OrderModel.find({ _id: { $in: orderIdObjs } });
  let amountToIncrement = 0;
  console.log(orders);
  for (const order of orders) {
    if (order.orderType === ORDER_TYPE.SIP) {
      const childOrders = await OrderModel.find({ sipPlanOrderId: order._id, status: ORDER_STATUS.SUCCESSFUL });
      for (const child of childOrders) {
        if (child.totalAmount) {
          amountToIncrement += parseFloat(child.totalAmount.toString());
        }
      }
    } else {
      if (order.status === ORDER_STATUS.SUCCESSFUL && order.totalAmount) {
        amountToIncrement += parseFloat(order.totalAmount.toString());
      }
    }
  }
  const updateResult = await OrderModel.updateMany({ _id: { $in: orderIdObjs } }, { goalId: goalIdObj, isLinkedToGoal: true });
  if (amountToIncrement > 0) {
    await increaseGoalCurrentAmount(goalId, amountToIncrement);
  }
  return updateResult;
};
var unassignOrdersFromGoal = async (orderIds, goalId, shouldDecrementAmount = true) => {
  const goalIdObj = db_default.getObjectId(goalId);
  let resolvedOrderIds = [];
  for (const id of orderIds) {
    if (id.startsWith(BUNDLE_ORDER_ID_PREFIX)) {
      const bundleOrders = await OrderModel.find({ uniqueBundleOrderId: id });
      resolvedOrderIds.push(...bundleOrders.map((o) => String(o._id)));
    } else {
      resolvedOrderIds.push(id);
    }
  }
  const orderIdObjs = resolvedOrderIds.map((id) => db_default.getObjectId(id));
  const orders = await OrderModel.find({ _id: { $in: orderIdObjs }, goalId: goalIdObj });
  let amountToDecrement = 0;
  for (const order of orders) {
    if (order.orderType === ORDER_TYPE.SIP) {
      const childOrders = await OrderModel.find({ sipPlanOrderId: order._id, status: ORDER_STATUS.SUCCESSFUL });
      for (const child of childOrders) {
        if (child.totalAmount) {
          amountToDecrement += parseFloat(child.totalAmount.toString());
        }
      }
    } else {
      if (order.status === ORDER_STATUS.SUCCESSFUL && order.totalAmount) {
        amountToDecrement += parseFloat(order.totalAmount.toString());
      }
    }
  }
  const updateResult = await OrderModel.updateMany({ _id: { $in: orderIdObjs }, goalId: goalIdObj }, { goalId: null, isLinkedToGoal: false });
  if (shouldDecrementAmount && amountToDecrement > 0) {
    await decreaseGoalCurrentAmount(goalId, amountToDecrement);
  }
  return updateResult;
};
var getSIPPlanOrdersForInvestor = async (investorId) => {
  const idObj = db_default.getObjectId(investorId);
  return await OrderModel.find({ mfPurchasePlanReferenceId: { $ne: null }, investorId: idObj, orderType: ORDER_TYPE.SIP }).populate([POPULATE_FUND_WITH_AMC, "goalId"]).sort({ placedAt: -1 });
};
var getPendingOrdersForInvestors = async (investorId) => {
  const idObj = db_default.getObjectId(investorId);
  return await OrderModel.find({ orderType: ORDER_TYPE.LUMPSUM, investorId: idObj, status: { $nin: [ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.CANCELLED] } }).populate([POPULATE_FUND_WITH_AMC, "bundleId", "goalId", "sipPlanOrderId"]).sort({ placedAt: -1 });
};
var getSIPOrdersForPlans = async (orderIds) => {
  const orderIdObjs = orderIds.map((id) => db_default.getObjectId(id));
  return await OrderModel.find({ isSIPPlanOrder: true, sipPlanOrderId: { $in: orderIdObjs }, orderType: ORDER_TYPE.LUMPSUM }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
};
var getOrdersByUniqueBundleOrderId = async (id) => {
  return await OrderModel.find({ uniqueBundleOrderId: id }).populate(POPULATE_FUND_WITH_AMC);
};
var getUnlinkedSuccessfulOrdersLumpsumForInvestor = async (investorId) => {
  const idObj = db_default.getObjectId(investorId);
  return await OrderModel.find({
    investorId: idObj,
    status: ORDER_STATUS.SUCCESSFUL,
    isLinkedToGoal: false
  }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
};
var getUnlinkedSuccessfulActiveOrdersSIPForInvestor = async (investorId) => {
  const idObj = db_default.getObjectId(investorId);
  return await OrderModel.find({
    investorId: idObj,
    transactionPlanStatus: { $in: [TRANSACTION_PLAN_STATUS.ACTIVE, TRANSACTION_PLAN_STATUS.COMPLETED] },
    isLinkedToGoal: false
  }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
};
var getOrdersLinkedWithGoals = async (goalIds) => {
  const goalIdObjs = goalIds.map((id) => db_default.getObjectId(id));
  return await OrderModel.find({ goalId: { $in: goalIdObjs }, isLinkedToGoal: true }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
};
var getSuccessfulChildOrdersBySIPPlanOrderIds = async (ids) => {
  const idObjs = ids.map((id) => db_default.getObjectId(id));
  return await OrderModel.find({
    sipPlanOrderId: { $in: idObjs },
    status: ORDER_STATUS.SUCCESSFUL
  }).populate(POPULATE_FUND_WITH_AMC);
};

// src/models/transactionmasters/transactionmaster.ts
var import_mongoose_paginate_v22 = __toESM(require("mongoose-paginate-v2"));
var mongoose4 = db_default.getInstance();
var ObjectId3 = mongoose4.Types.ObjectId;
var transactionSchema = new mongoose4.Schema({
  orderId: { type: ObjectId3, ref: constants_default.RELATIONAL_DB_NAMES.ORDERS, required: true },
  investorId: { type: ObjectId3, ref: constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
  fundId: { type: ObjectId3, ref: constants_default.RELATIONAL_DB_NAMES.FUNDS, required: true },
  mfPurchaseReferenceId: { type: String },
  mfPurchaseOldReferenceId: { type: Number },
  mfRedemptionReferenceId: { type: String },
  mfRedemptionOldReferenceId: { type: Number },
  // Financial Details
  transactionType: { type: String, enum: Object.values(TRANSACTION_TYPE) },
  amount: { type: mongoose4.Schema.Types.Decimal128 },
  navAtExecution: { type: mongoose4.Schema.Types.Decimal128, default: 0 },
  // These are filled AFTER the AMC confirms allotment (usually T+1 or T+2)
  units: { type: mongoose4.Schema.Types.Decimal128, default: 0 },
  nav: { type: mongoose4.Schema.Types.Decimal128, default: 0 },
  allotmentDate: { type: Date },
  folioNumber: { type: String },
  externalRtaId: { type: String },
  paymentId: { type: ObjectId3, ref: constants_default.RELATIONAL_DB_NAMES.PAYMENTS },
  status: { type: String, enum: Object.values(TRANSACTION_STATUS) },
  placedAt: { type: Date, default: Date.now }
}, { timestamps: true });
transactionSchema.plugin(import_mongoose_paginate_v22.default);
var TransactionModel = mongoose4.model(constants_default.RELATIONAL_DB_NAMES.TRANSACTIONS, transactionSchema);
var transactionmaster_default = TransactionModel;
var createTransaction = async (txObj) => {
  return await TransactionModel.create(txObj);
};
var updateTransactionById = async (id, updateObj) => {
  const idObj = db_default.getObjectId(id);
  return await TransactionModel.findOneAndUpdate({ _id: idObj }, updateObj, { new: true });
};
var getTransactionById = async (id) => {
  const idObj = db_default.getObjectId(id);
  return await TransactionModel.findOne({ _id: idObj });
};
var getTransactionByMfPurchaseReferenceId = async (refId) => {
  return await TransactionModel.findOne({ mfPurchaseReferenceId: refId });
};
var getTransactionByMfRedemptionReferenceId = async (refId) => {
  return await TransactionModel.findOne({ mfRedemptionReferenceId: refId });
};
var getTransactionsByInvestorId = async (id) => {
  const transactions = await TransactionModel.find({ investorId: db_default.getObjectId(id) }).populate([
    {
      path: "fundId",
      populate: {
        path: "amcId"
      }
    },
    { path: "paymentId" },
    { path: "orderId" },
    { path: "investorId" }
  ]);
  return transactions;
};
var getTransactionsByOrderIds = async (orderIds) => {
  const idObjs = orderIds.map((id) => db_default.getObjectId(id));
  return await TransactionModel.find({ orderId: { $in: idObjs } }).populate([{ path: "paymentId" }, { path: "fundId" }]);
};
var getTransactionByOrderId = async (orderId) => {
  const idObj = db_default.getObjectId(orderId);
  return await TransactionModel.findOne({ orderId: idObj }).populate("paymentId");
};

// src/logic/orders.ts
var import_date_fns = require("date-fns");
var import_http_status3 = __toESM(require("http-status"));

// src/utils/purchases/mfpurchases.ts
var import_nanoid = require("nanoid");
function generateUniqueBundleOrderId() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const nanoid3 = (0, import_nanoid.customAlphabet)(alphabet, 12);
  const id = nanoid3();
  const parts = id.match(/.{1,4}/g);
  return `${BUNDLE_ORDER_ID_PREFIX}${parts?.join("-")}`;
}
async function createMFOrder(payload) {
  try {
    logger.info("Calling Fintech Primitives create MF order", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
    const resp = await FintechPrimitivesServiceClient.post(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload);
    logger.info("Fintech Primitives MF create response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error creating MF Order:", error.response?.data || error.message || error);
    throw new Error("Failed to MF Order");
  }
}
async function createBatchMFOrder(payload) {
  try {
    const resp = await FintechPrimitivesServiceClient.post(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_BATCH_MF_ORDER, payload);
    logger.info("Fintech Primitives MF batch create response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error creating batch MF Order:", error.response?.data || error.message || error);
    throw new Error("Failed to MF batch Order");
  }
}
async function updateMFOrder(payload) {
  try {
    logger.info("Calling Fintech Primitives update MF order", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
    const resp = await FintechPrimitivesServiceClient.patch(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload);
    logger.info("Fintech Primitives MF update response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error updating MF order:", error.response?.data || error.message || error);
    throw new Error("Failed to update MF order");
  }
}
async function updateBatchMFOrder(payload) {
  try {
    logger.info("Calling Fintech Primitives update batch MF order", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_BATCH_MF_ORDER, payload });
    const resp = await FintechPrimitivesServiceClient.patch(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_BATCH_MF_ORDER, payload);
    logger.info("Fintech Primitives MF batch update response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error updating MF batch order:", error.response?.data || error.message || error);
    throw new Error("Failed to update MF batch order");
  }
}
async function createMFRedemption(payload) {
  try {
    logger.info("Calling Fintech Primitives create MF redemption", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER, payload });
    const resp = await FintechPrimitivesServiceClient.post(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER, payload);
    logger.info("Fintech Primitives MF redemption response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error creating MF redemption:", error.response?.data || error.message || error);
    throw new Error("Failed to create MF redemption");
  }
}
async function updateMFRedemption(payload) {
  try {
    logger.info("Calling Fintech Primitives update MF redemption", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER, payload });
    const resp = await FintechPrimitivesServiceClient.patch(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_REDEMPTION_ORDER, payload);
    logger.info("Fintech Primitives MF redemption update response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error updating MF redemption:", error.response?.data || error.message || error);
    throw new Error("Failed to update MF redemption");
  }
}
async function createPurchasePlanSIP(payload) {
  try {
    logger.info("Calling Fintech Primitives create Purchase Plan SIP", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload });
    const resp = await FintechPrimitivesServiceClient.post(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload);
    logger.info("Fintech Primitives Purchase Plan SIP response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error creating Purchase Plan SIP:", error.response?.data || error.message || error);
    throw new Error("Failed to create Purchase Plan SIP");
  }
}
async function createBatchPurchasePlanSIP(payload) {
  try {
    const resp = await FintechPrimitivesServiceClient.post(fintech_primitives_default.ENDPOINTS.CREATE_BATCH_PATCH_PURCHASE_PLAN_SIP, payload);
    logger.info("Fintech Primitives Purchase Plan SIP response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error creating Purchase Plan SIP:", error.response?.data || error.message || error);
    throw new Error("Failed to create Purchase Plan SIP");
  }
}
async function updatePurchasePlanSIP(payload) {
  try {
    logger.info("Calling Fintech Primitives update Purchase Plan SIP", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload });
    const resp = await FintechPrimitivesServiceClient.patch(fintech_primitives_default.ENDPOINTS.CREATE_PATCH_PURCHASE_PLAN_SIP, payload);
    logger.info("Fintech Primitives Purchase Plan SIP response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error updating Purchase Plan SIP:", error.response?.data || error.message || error);
    throw new Error("Failed to update Purchase Plan SIP");
  }
}
async function generateSIPInstallment(payload) {
  try {
    logger.info("Calling Fintech Primitives Generate Installment SIP", { endpoint: fintech_primitives_default.ENDPOINTS.GENERATE_SIP_INSTALLMENT, payload });
    const resp = await FintechPrimitivesServiceClient.post(fintech_primitives_default.ENDPOINTS.GENERATE_SIP_INSTALLMENT, payload);
    logger.info("Fintech Primitives Generate Installment SIP response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error updating Purchase Plan SIP:", error.response?.data || error.message || error);
    throw new Error("Failed to Generate Installment SIP");
  }
}

// src/logic/orders.ts
function getNextInstallmentDate(fromDate, frequency, installmentDay, businessDays) {
  let nextDate = new Date(fromDate);
  const isHoliday = (date) => businessDays && businessDays.has((0, import_date_fns.format)(date, "yyyy-MM-dd"));
  const adjustToNextBusinessDay = (date) => {
    let d = new Date(date);
    while (isHoliday(d)) {
      d = (0, import_date_fns.addDays)(d, 1);
    }
    return d;
  };
  switch (frequency) {
    case SIP_FREQUENCY.DAILY:
      nextDate = (0, import_date_fns.addDays)(nextDate, 1);
      nextDate = adjustToNextBusinessDay(nextDate);
      break;
    case SIP_FREQUENCY.DAY_IN_A_WEEK:
      let dayOfWeek = (0, import_date_fns.getDay)(nextDate);
      let targetDay = installmentDay;
      let jsTargetDay = targetDay % 7;
      let daysToAdd = (jsTargetDay - dayOfWeek + 7) % 7;
      if (daysToAdd === 0) daysToAdd = 7;
      nextDate = (0, import_date_fns.addDays)(nextDate, daysToAdd);
      nextDate = adjustToNextBusinessDay(nextDate);
      break;
    case SIP_FREQUENCY.FOUR_TIMES_A_MONTH:
      {
        const days = [1, 8, 15, 22];
        let month = (0, import_date_fns.getMonth)(nextDate);
        let year = (0, import_date_fns.getYear)(nextDate);
        let candidates = days.map((d) => new Date(year, month, d)).filter((d) => (0, import_date_fns.isAfter)(d, nextDate));
        if (candidates.length === 0) {
          month = (month + 1) % 12;
          if (month === 0) year += 1;
          candidates = days.map((d) => new Date(year, month, d));
        }
        nextDate = candidates[0] || new Date(year, month, installmentDay);
        nextDate = adjustToNextBusinessDay(nextDate);
      }
      break;
    case SIP_FREQUENCY.DAY_IN_A_FORTNIGHT:
      {
        let dayOfWeek2 = (0, import_date_fns.getDay)(nextDate);
        let jsTargetDay2 = installmentDay % 7;
        let daysToAdd2 = (jsTargetDay2 - dayOfWeek2 + 7) % 7;
        if (daysToAdd2 === 0) daysToAdd2 = 7;
        nextDate = (0, import_date_fns.addDays)(nextDate, daysToAdd2 + 7);
        nextDate = adjustToNextBusinessDay(nextDate);
      }
      break;
    case SIP_FREQUENCY.TWICE_A_MONTH:
      {
        const days = [8, 22];
        let month = (0, import_date_fns.getMonth)(nextDate);
        let year = (0, import_date_fns.getYear)(nextDate);
        let candidates = days.map((d) => new Date(year, month, d)).filter((d) => (0, import_date_fns.isAfter)(d, nextDate));
        if (candidates.length === 0) {
          month = (month + 1) % 12;
          if (month === 0) year += 1;
          candidates = days.map((d) => new Date(year, month, d));
        }
        nextDate = candidates[0] || new Date(year, month, installmentDay);
        nextDate = adjustToNextBusinessDay(nextDate);
      }
      break;
    case SIP_FREQUENCY.MONTHLY:
      {
        let month = (0, import_date_fns.getMonth)(nextDate) + 1;
        let year = (0, import_date_fns.getYear)(nextDate);
        let day = installmentDay;
        if (day > 28) day = 1;
        let candidate = new Date(year, month, day);
        if (!(0, import_date_fns.isAfter)(candidate, nextDate)) {
          month = (month + 1) % 12;
          if (month === 0) year += 1;
          candidate = new Date(year, month, day);
        }
        nextDate = candidate;
        nextDate = adjustToNextBusinessDay(nextDate);
      }
      break;
    case SIP_FREQUENCY.QUARTERLY:
      {
        let month = (0, import_date_fns.getMonth)(nextDate);
        let year = (0, import_date_fns.getYear)(nextDate);
        let day = installmentDay > 28 ? 1 : installmentDay;
        let candidate = new Date(year, month + 3, day);
        nextDate = candidate;
        nextDate = adjustToNextBusinessDay(nextDate);
      }
      break;
    case SIP_FREQUENCY.HALF_YEARLY:
      {
        let month = (0, import_date_fns.getMonth)(nextDate);
        let year = (0, import_date_fns.getYear)(nextDate);
        let day = installmentDay > 28 ? 1 : installmentDay;
        let candidate = new Date(year, month + 6, day);
        nextDate = candidate;
        nextDate = adjustToNextBusinessDay(nextDate);
      }
      break;
    case SIP_FREQUENCY.YEARLY:
      {
        let month = (0, import_date_fns.getMonth)(nextDate);
        let year = (0, import_date_fns.getYear)(nextDate) + 1;
        let day = installmentDay > 28 ? 1 : installmentDay;
        let candidate = new Date(year, month, day);
        nextDate = candidate;
        nextDate = adjustToNextBusinessDay(nextDate);
      }
      break;
    default:
      throw new AppError("Unsupported frequency: " + frequency, import_http_status3.default.BAD_REQUEST);
  }
  return nextDate;
}
var TransformSIPOrders = (plans, orders, transactions) => {
  return plans.map((plan) => {
    let childOrders = orders.filter((od) => String(od.sipPlanOrderId) === String(plan._id));
    let childOrderIds = new Set(childOrders.map((od) => String(od._id)));
    let transactionForOrder = transactions.filter((tx) => childOrderIds.has(String(tx.orderId)));
    return {
      id: plan?._id,
      isActive: plan?.sipDetails.isActive ? true : false,
      funds: plan?.items.map((item) => ({
        logo: item?.fundId?.amcId?.image,
        name: item?.fundId?.schemeName,
        amount: parseFloat(item?.amount)
      })),
      statusText: TRANSACTION_PLAN_LABELS[plan?.transactionPlanStatus] || plan?.transactionPlanStatus,
      isReviewCompleted: plan.transactionPlanStatus === TRANSACTION_PLAN_STATUS.REVIEW_COMPLETED ? true : false,
      lastInstallmentDate: plan?.sipDetails.lastInstallmentDate,
      nextInstallmentDate: plan?.sipDetails.nextInstallmentDate,
      numberOfInstallments: plan?.sipDetails.totalInstallments,
      completedInstallments: plan?.sipDetails.filledInstallments,
      transactions: transactionForOrder && transactionForOrder.length > 0 ? transactionForOrder.map((tx) => ({
        amount: parseFloat(tx?.amount),
        statusText: tx?.status,
        paymentStatus: tx?.paymentId?.status,
        date: formatISODate(tx?.placedAt),
        placedAt: tx?.placedAt
      })).sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()) : [],
      isLinkedToGoal: !!plan?.goalId,
      goalName: plan?.goalId?.goalName || "",
      placedAt: plan?.placedAt
    };
  });
};
var GenerateSIPInstallment = async (order) => {
  try {
    console.log(`Proc essing SIP Order ID: ${order._id}, Investor ID: ${order.investorId}, Current Installments Filled: ${order.sipDetails.filledInstallments}/${order.sipDetails.totalInstallments}`);
    let nextInstallmentDateFromDBRaw = order.sipDetails.nextInstallmentDate;
    let nextInstallmentDateFromDB = (0, import_date_fns.format)(nextInstallmentDateFromDBRaw, "yyyy-MM-dd");
    const today = (0, import_date_fns.format)(/* @__PURE__ */ new Date(), "yyyy-MM-dd");
    let calculatedNextInstallmentDate = getNextInstallmentDate(
      order.sipDetails.filledInstallments === 0 ? /* @__PURE__ */ new Date() : order.sipDetails.lastInstallmentDate,
      order.sipDetails.frequency,
      order.sipDetails.installmentDay
    );
    console.log(`Calculated next installment date for Order ID: ${order._id} is ${(0, import_date_fns.format)(calculatedNextInstallmentDate, "yyyy-MM-dd")}`);
    if ((0, import_date_fns.isAfter)(today, nextInstallmentDateFromDB)) {
      logger.info(`Next installment date ${nextInstallmentDateFromDB} is in the past for order ID: ${order._id}. Calibrating...`);
      await calibrateSIP(order.mfPurchasePlanReferenceId);
      const updatedOrder = await getOrderById(String(order._id));
      if (!updatedOrder) {
        logger.error(`Could not reload order ${order._id} after calibration`);
        return;
      }
      order = updatedOrder;
      nextInstallmentDateFromDB = (0, import_date_fns.format)(order.sipDetails.nextInstallmentDate, "yyyy-MM-dd");
      calculatedNextInstallmentDate = getNextInstallmentDate(
        order.sipDetails.filledInstallments === 0 ? /* @__PURE__ */ new Date() : order.sipDetails.lastInstallmentDate,
        order.sipDetails.frequency,
        order.sipDetails.installmentDay
      );
    }
    if ((0, import_date_fns.isAfter)(nextInstallmentDateFromDB, today)) {
      logger.warn(`Next installment date ${nextInstallmentDateFromDB} is in the future for order ID: ${order._id}. Skipping installment generation.`);
      return;
    }
    if ((0, import_date_fns.isEqual)(nextInstallmentDateFromDB, today)) {
      let isAllInstallmentsFilled = order.sipDetails.filledInstallments + 1 >= order.sipDetails.totalInstallments;
      let installment = await generateSIPInstallment({
        plan: order?.mfPurchasePlanReferenceId
      });
      logger.info("Generated Installment", installment);
      if (installment && installment?.id) {
        await updateOrderById(order._id, {
          "sipDetails.lastInstallmentDate": order.sipDetails.nextInstallmentDate,
          "sipDetails.nextInstallmentDate": calculatedNextInstallmentDate,
          "sipDetails.filledInstallments": order.sipDetails.filledInstallments + 1,
          "sipDetails.isActive": isAllInstallmentsFilled ? false : true,
          transactionPlanStatus: isAllInstallmentsFilled ? TRANSACTION_PLAN_STATUS.COMPLETED : TRANSACTION_PLAN_STATUS.ACTIVE
        });
        let subOrder = await createOrder({
          investorId: order.investorId,
          orderType: ORDER_TYPE.LUMPSUM,
          totalAmount: installment?.amount,
          isSIPPlanOrder: true,
          sipPlanOrderId: order._id,
          status: installment?.state,
          items: order?.items
        });
        if (subOrder) {
          await createTransaction({
            orderId: subOrder._id,
            investorId: subOrder.investorId,
            fundId: subOrder.items?.[0]?.fundId,
            amount: subOrder.items?.[0]?.amount,
            transactionType: TRANSACTION_TYPE.BUY,
            status: TRANSACTION_STATUS.PENDING,
            mfPurchaseReferenceId: installment?.id,
            mfPurchaseOldReferenceId: installment?.old_id
          });
        }
        await updateMFOrder({
          id: installment?.id,
          state: ORDER_STATUS.CONFIRMED
        });
      }
    } else {
      logger.warn(`Calculated next installment date ${(0, import_date_fns.format)(calculatedNextInstallmentDate, "yyyy-MM-dd")} does not match today's date for order ID: ${order._id}. Skipping installment generation.`);
      return;
    }
  } catch (err) {
  }
};
var TransformPendingOrders = (orders, transactions) => {
  let processedOrders = [];
  let bundlesMap = /* @__PURE__ */ new Map();
  orders.map((order) => {
    let item = order?.items?.[0] || {};
    let transactionForOrder = transactions.find((tx) => String(tx.orderId) === String(order._id));
    if (transactionForOrder && transactionForOrder.transactionType === TRANSACTION_TYPE.BUY) {
      if (order.uniqueBundleOrderId) {
        const fundData = {
          logo: item?.fundId?.amcId?.image,
          fundName: item?.fundId?.schemeName || "Unknown Fund",
          status: ORDER_STATUS_TEXT[order.status] || order.status,
          amount: parseFloat(String(order.totalAmount || 0))
        };
        if (bundlesMap.has(order.uniqueBundleOrderId)) {
          let existing = bundlesMap.get(order.uniqueBundleOrderId);
          existing.amount += parseFloat(String(order.totalAmount || 0));
          existing.orders.push(fundData);
        } else {
          bundlesMap.set(order.uniqueBundleOrderId, {
            isBundleOrder: true,
            orderId: order.uniqueBundleOrderId,
            transactionId: null,
            logo: item?.fundId?.amcId?.image,
            fundName: order.bundleId?.schemeName || "Bundle Purchase",
            fundId: order.bundleId?._id || order.bundleId,
            amount: parseFloat(String(order.totalAmount || 0)),
            statusText: ORDER_STATUS_TEXT[order.status] || order.status,
            isPending: order.status === ORDER_STATUS.PENDING,
            isFailed: order.status === ORDER_STATUS.FAILED,
            isPaymentCompleted: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.SUCCESS,
            investmentType: order.orderType,
            isLinkedToGoal: !!order?.goalId,
            goalName: order?.goalId?.goalName || "",
            date: order?.placedAt,
            orders: [fundData]
          });
        }
      } else {
        processedOrders.push({
          orderId: order?._id,
          transactionId: transactionForOrder?._id || "",
          fundName: item?.fundId?.schemeName,
          fundId: item?.fundId?._id,
          logo: item?.fundId?.amcId?.image,
          amount: parseFloat(String(item?.amount || order.totalAmount)),
          statusText: ORDER_STATUS_TEXT[order.status] || order.status,
          status: order.status,
          isPending: order.status === ORDER_STATUS.PENDING,
          isFailed: order.status === ORDER_STATUS.FAILED,
          isPaymentCompleted: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.SUCCESS,
          isPaymentPending: transactionForOrder?.paymentId?.status === PAYMENT_STATUS.PENDING,
          investmentType: order.orderType,
          isLinkedToGoal: !!order?.goalId,
          goalName: order?.goalId?.goalName || "",
          date: order?.placedAt,
          isSIPPlanOrder: order?.isSIPPlanOrder
        });
      }
    }
  });
  for (let bundleOrder of bundlesMap.values()) {
    processedOrders.push(bundleOrder);
  }
  processedOrders.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return processedOrders;
};
var TransformLinkableOrders = (orders) => {
  let transformedOrders = [];
  orders.map((order) => {
    let item = order?.items?.[0];
    if (order?.orderType === ORDER_TYPE.LUMPSUM && !order?.isSIPPlanOrder) {
      transformedOrders.push({
        orderId: order?._id,
        fundName: item?.fundId?.schemeName,
        logo: item?.fundId?.amcId?.image,
        amount: parseFloat(String(item?.amount))
      });
    } else if (order?.orderType === ORDER_TYPE.SIP) {
      transformedOrders.push({
        orderId: order?._id,
        fundName: item?.fundId?.schemeName,
        logo: item?.fundId?.amcId?.image,
        amount: parseFloat(String(item?.amount)),
        isSIP: true,
        sipFrequency: order?.sipDetails?.frequency
      });
    }
  });
  return transformedOrders;
};
var TransformGoalsOrders = (goals, orders) => {
  let transformedGoals = [];
  goals.map((goal) => {
    let goalOrders = orders.filter((order) => String(order.goalId) === String(goal._id));
    transformedGoals.push({
      goalId: goal?._id,
      goalCategory: goal?.goalCategory,
      goalName: goal?.goalName,
      targetAmount: goal?.targetAmount,
      currentAmount: goal?.currentAmount,
      completedPercentage: Math.round(goal?.currentAmount / goal?.targetAmount * 100),
      targetDate: goal?.targetDate,
      startDate: goal?.startDate,
      completionDate: goal?.completionDate,
      cancelledDate: goal?.cancelledDate,
      isOverdue: goal?.isOverdue ?? false,
      isAchieved: goal?.goalStatus === GOAL_STATUS.ACHIEVED,
      isCancelled: goal?.goalStatus === GOAL_STATUS.CANCELLED,
      contributions: goal?.contributions && goal.contributions.length > 0 ? goal.contributions.map((c) => ({
        fundName: c.fundName,
        amount: c.amountContributed,
        isSnapshot: true
      })) : goalOrders.map((val) => {
        const item = val?.items?.[0];
        if (val.orderType === ORDER_TYPE.LUMPSUM) {
          return {
            orderId: val?._id,
            date: val?.placedAt,
            status: val?.status,
            fundName: item?.fundId?.schemeName,
            logo: item?.fundId?.amcId?.image,
            fundId: item?.fundId?._id,
            amount: parseFloat(String(item?.amount))
          };
        } else if (val.orderType === ORDER_TYPE.SIP) {
          return {
            orderId: val?._id,
            amount: parseFloat(String(item?.amount)),
            date: val?.placedAt,
            status: val?.status,
            logo: item?.fundId?.amcId?.image,
            fundName: item?.fundId?.schemeName,
            fundId: item?.fundId?._id,
            isSIP: true,
            sipFrequency: val?.sipDetails?.frequency
          };
        }
      })
    });
  });
  return transformedGoals;
};

// src/worker/sip-worker.ts
async function generateSIPInstallments() {
  try {
    const activeOrders = await getActiveSIPOrders();
    console.log(`Found ${activeOrders.length} active SIP orders to process for installment generation.`);
    activeOrders.forEach(async (order) => {
      await GenerateSIPInstallment(order);
      logger.info(`Generating installment for SIP Order ID: ${order._id}, Investor ID: ${order.investorId}, Next Installment Date: ${order.sipDetails.nextInstallmentDate}`);
    });
  } catch (err) {
    logger.error("Error generating SIP installments:", err);
  }
}

// src/enums/media.ts
var MEDIA_TYPE = {
  IMAGE: "IMAGE",
  VIDEO: "VIDEO",
  DOCUMENT: "DOCUMENT"
};

// src/models/media.ts
var import_mongoose_paginate_v23 = __toESM(require("mongoose-paginate-v2"));
var mongoose5 = db_default.getInstance();
var MediaSchema = new mongoose5.Schema({
  storageKey: { type: String, required: true, index: true },
  mediaType: { type: String, enum: Object.values(MEDIA_TYPE), required: true },
  mimeType: { type: String, required: true },
  userId: { type: mongoose5.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.USERS, required: true, index: true },
  status: { type: String, enum: Object.values(MEDIA_STATUS), default: MEDIA_STATUS.PENDING },
  metadata: {
    width: { type: Number },
    height: { type: Number },
    size: { type: Number },
    duration: { type: Number },
    originalName: { type: String }
  }
}, { timestamps: true });
MediaSchema.plugin(import_mongoose_paginate_v23.default);
var MediaModal = mongoose5.model(constants_default.RELATIONAL_DB_NAMES.MEDIA, MediaSchema);
var createMedia = async (media) => {
  return await MediaModal.create(media);
};
var updateMediaStatus = async (_id, status) => {
  return await MediaModal.findByIdAndUpdate(_id, { status }, { new: true });
};
var deleteOldPendingMedia = async (olderThanHours) => {
  const cutoff = /* @__PURE__ */ new Date();
  cutoff.setHours(cutoff.getHours() - olderThanHours);
  return await MediaModal.deleteMany({
    status: MEDIA_STATUS.PENDING,
    createdAt: { $lt: cutoff }
  });
};

// src/worker/media-cleanup.ts
async function cleanupPendingMedia() {
  try {
    const result = await deleteOldPendingMedia(24);
    if (result.deletedCount > 0) {
      logger.info(`Cleaned up ${result.deletedCount} pending media records.`);
    }
  } catch (err) {
    logger.error("Error during media cleanup job:", err);
  }
}

// src/logic/goals.ts
async function finalizeGoalSnapshot(goal, finalStatus, date, preFetchedOrders, preFetchedChildOrders) {
  const goalIdStr = String(goal._id);
  let goalOrders = preFetchedOrders ? preFetchedOrders.filter((o) => String(o.goalId) === goalIdStr) : await getOrdersByGoalIds([goalIdStr]);
  const contributionsMap = /* @__PURE__ */ new Map();
  const sipOrderIds = goalOrders.filter((o) => o.orderType === ORDER_TYPE.SIP).map((o) => String(o._id));
  let childOrdersForGoal = [];
  if (preFetchedChildOrders) {
    childOrdersForGoal = preFetchedChildOrders.filter((c) => sipOrderIds.includes(String(c.sipPlanOrderId)));
  } else if (sipOrderIds.length > 0) {
    childOrdersForGoal = await getSuccessfulChildOrdersBySIPPlanOrderIds(sipOrderIds);
  }
  for (const order of goalOrders) {
    if (order.orderType === ORDER_TYPE.SIP) {
      const children = childOrdersForGoal.filter((c) => String(c.sipPlanOrderId) === String(order._id));
      for (const child of children) {
        const schemeName = child.items?.[0]?.fundId?.schemeName || "Unknown Fund";
        const amount = parseFloat(child.totalAmount?.toString() || "0");
        contributionsMap.set(schemeName, (contributionsMap.get(schemeName) || 0) + amount);
      }
    } else if (order.orderType === ORDER_TYPE.LUMPSUM && order.status === ORDER_STATUS.SUCCESSFUL) {
      const schemeName = order.items?.[0]?.fundId?.schemeName || "Unknown Fund";
      const amount = parseFloat(order.totalAmount?.toString() || "0");
      contributionsMap.set(schemeName, (contributionsMap.get(schemeName) || 0) + amount);
    }
  }
  goal.contributions = Array.from(contributionsMap.entries()).map(([fundName, amountContributed]) => ({
    fundName,
    amountContributed
  }));
  goal.goalStatus = finalStatus;
  goal.completionDate = finalStatus === GOAL_STATUS.ACHIEVED ? date : void 0;
  goal.cancelledDate = finalStatus === GOAL_STATUS.CANCELLED ? date : void 0;
  goal.isOverdue = false;
  await goal.save();
  const orderIds = goalOrders.map((o) => String(o._id));
  if (orderIds.length > 0) {
    await unassignOrdersFromGoal(orderIds, goalIdStr, false);
  }
  logger.info(`Goal finalization complete: ${goalIdStr} status set to ${finalStatus}`);
  return goal;
}

// src/worker/goal-worker.ts
async function processGoalDeadlines() {
  try {
    const currentDate = /* @__PURE__ */ new Date();
    const activeGoals = await getActiveGoalsPassingDeadline(currentDate);
    if (activeGoals.length === 0) return;
    logger.info(`Found ${activeGoals.length} active goals passing operational deadlines. Processing bulk updates...`);
    const achievedGoals = activeGoals.filter((g) => (g.currentAmount || 0) >= g.targetAmount);
    const overdueGoals = activeGoals.filter((g) => (g.currentAmount || 0) < g.targetAmount);
    if (overdueGoals.length > 0) {
      for (const goal of overdueGoals) {
        goal.isOverdue = true;
        await goal.save();
      }
      logger.info(`Flagged ${overdueGoals.length} goals as OVERDUE.`);
    }
    if (achievedGoals.length > 0) {
      const achievedGoalIds = achievedGoals.map((g) => String(g._id));
      const allLinkedOrders = await getOrdersByGoalIds(achievedGoalIds);
      const sipOrderIds = allLinkedOrders.filter((o) => o.orderType === ORDER_TYPE.SIP).map((o) => String(o._id));
      let allChildOrders = [];
      if (sipOrderIds.length > 0) {
        allChildOrders = await getSuccessfulChildOrdersBySIPPlanOrderIds(sipOrderIds);
      }
      for (const goal of achievedGoals) {
        await finalizeGoalSnapshot(
          goal,
          GOAL_STATUS.ACHIEVED,
          currentDate,
          allLinkedOrders,
          allChildOrders
        );
      }
      logger.info(`Bulk processing of ${achievedGoals.length} achieved goals complete.`);
    }
  } catch (err) {
    logger.error("Error in optimized chronological goal processing:", err);
  }
}

// src/worker/worker.ts
var import_node_cron = __toESM(require("node-cron"));
var StartWorker = () => {
  console.log("Worker started and scheduled tasks are set up.");
  import_node_cron.default.schedule("0 * * * *", async () => {
    await generateSIPInstallments();
  });
  import_node_cron.default.schedule("0 0 * * *", async () => {
    await cleanupPendingMedia();
  });
  import_node_cron.default.schedule("*/2 * * * *", async () => {
    await processGoalDeadlines();
  });
};

// src/models/mutualfundsmaster.ts
var import_mongoose_paginate_v25 = __toESM(require("mongoose-paginate-v2"));

// src/preload/fund.ts
var INDIVIDUAL_FUNDS = [
  {
    "isin": "INF209K01090",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.LARGE_CAP,
    "amc": "B"
  },
  {
    "isin": "INF209K01108",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.MID_CAP,
    "amc": "B"
  },
  {
    "isin": "INF209K01132",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.SMALL_CAP,
    "amc": "B"
  },
  {
    "isin": "INF209K01140",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.MID_CAP,
    "amc": "B"
  },
  {
    "isin": "INF109K01365",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.LARGE_AND_MID_CAP,
    "amc": "P"
  },
  {
    "isin": "INF109K01399",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.EQUITY_HYBRID,
    "amc": "P"
  },
  {
    "isin": "INF109K01381",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.FLEXI_CAP,
    "amc": "P"
  },
  {
    "isin": "INF109K01407",
    "category": FUND_CATEGORY.EQUITY,
    "subCategory": FUND_SUB_CATEGORY.LARGE_CAP,
    "amc": "P"
  }
];

// src/models/amcmaster.ts
var import_mongoose_paginate_v24 = __toESM(require("mongoose-paginate-v2"));
var mongoose6 = db_default.getInstance();
var AMCSchema = new mongoose6.Schema({
  name: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  image: { type: String, required: true },
  code: { type: String, required: true, unique: true }
}, { timestamps: true });
AMCSchema.plugin(import_mongoose_paginate_v24.default);
var AMCModal = mongoose6.model(constants_default.RELATIONAL_DB_NAMES.AMCS, AMCSchema);

// src/plugin/decimal-transform.ts
var globalDecimalTransformer = (schema) => {
  const transform = (doc, ret) => {
    for (const key in ret) {
      if (ret[key] && typeof ret[key] === "object" && ret[key]._bsontype === "Decimal128") {
        ret[key] = parseFloat(ret[key].toString());
      }
    }
    return ret;
  };
  schema.set("toJSON", { transform, virtuals: true });
  schema.set("toObject", { transform, virtuals: true });
};

// src/models/mutualfundsmaster.ts
var mongoose7 = db_default.getInstance();
var StockSchema = new mongoose7.Schema({
  stockName: { type: String, required: true },
  isin: { type: String },
  weightage: { type: Number, required: true }
}, { timestamps: false, _id: false });
var BundleSchema = new mongoose7.Schema({
  fundId: {
    type: mongoose7.Schema.Types.ObjectId,
    ref: constants_default.RELATIONAL_DB_NAMES.FUNDS
  },
  percentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  }
});
var ThresholdsSchema = new mongoose7.Schema({
  type: { type: String, enum: Object.values(TRANSACTION_TYPE2) },
  frequency: { type: String, enum: Object.values(SIP_FREQUENCY) },
  amountMin: { type: mongoose7.Schema.Types.Decimal128 },
  additionalAmountMin: { type: mongoose7.Schema.Types.Decimal128 },
  amountMax: { type: mongoose7.Schema.Types.Decimal128 },
  additionalAmountMax: { type: mongoose7.Schema.Types.Decimal128 },
  amountMultiples: { type: mongoose7.Schema.Types.Decimal128 },
  additionalAmountMultiples: { type: mongoose7.Schema.Types.Decimal128 },
  installmentsMin: { type: mongoose7.Schema.Types.Decimal128 },
  unitsMin: { type: mongoose7.Schema.Types.Decimal128 },
  unitsMax: { type: mongoose7.Schema.Types.Decimal128 },
  unitMultiples: { type: mongoose7.Schema.Types.Decimal128 },
  dates: { type: Array }
});
var MutualFundMasterSchema = new mongoose7.Schema({
  amcId: { type: mongoose7.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.AMCS },
  fundName: { type: String, required: true, trim: true },
  schemeName: { type: String, required: false, trim: true },
  amfiId: { type: String, required: false, trim: true },
  bundleId: { type: String, index: { unique: true, sparse: true } },
  isin: {
    type: String,
    uppercase: true,
    index: {
      unique: true,
      sparse: true
      // Vital: Allows multiple 'null' ISINs for bundles
    }
  },
  isActive: { type: Boolean, default: true },
  category: { type: String, enum: Object.values(FUND_CATEGORY) },
  subCategory: {
    type: String,
    enum: Object.values(FUND_SUB_CATEGORY)
  },
  fundType: { type: String, enum: Object.values(FUND_TYPE) },
  option: { type: String, enum: Object.values(FUND_OPTION) },
  idcwOption: { type: String, enum: Object.values(IDCW_OPTION) },
  isCustomized: { type: Boolean, default: false },
  customizedFromFundId: { type: mongoose7.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.FUNDS, default: null },
  package: { type: String, enum: Object.values(FUND_PACKAGE), required: true, default: FUND_PACKAGE.INDIVIDUAL },
  underlyingStocks: [StockSchema],
  bundleConstituents: [BundleSchema],
  thresholds: [ThresholdsSchema]
}, { timestamps: true });
MutualFundMasterSchema.pre("save", function(next) {
  if (this.package === FUND_PACKAGE.BUNDLE && this.bundleConstituents.length > 0) {
    const total = this.bundleConstituents.reduce((sum, item) => sum + item.percentage, 0);
    if (Math.abs(total - 100) > 0.01) {
      return next(new Error("Total bundle percentage must equal 100%"));
    }
  }
  next();
});
MutualFundMasterSchema.plugin(import_mongoose_paginate_v25.default);
MutualFundMasterSchema.plugin(globalDecimalTransformer);
ThresholdsSchema.plugin(globalDecimalTransformer);
var mutualFundMasterModal = mongoose7.model(constants_default.RELATIONAL_DB_NAMES.FUNDS, MutualFundMasterSchema);
async function getFundByBundleId(bundleId) {
  return await mutualFundMasterModal.findOne({ package: FUND_PACKAGE.BUNDLE, bundleId, isActive: true }).populate({
    path: "bundleConstituents.fundId",
    select: "-_id -__v -createdAt -updatedAt -fundName ",
    populate: {
      path: "amcId",
      select: "name code image -_id"
    }
  }).select("-__v -createdAt -updatedAt").lean();
}
async function getIndividualMutualFunds() {
  const funds = await mutualFundMasterModal.find({ package: FUND_PACKAGE.INDIVIDUAL, isActive: true }).populate("amcId", "name code image -_id").select("-__v -createdAt -updatedAt").lean();
  return funds;
}
async function getBundleMutualFunds() {
  const funds = await mutualFundMasterModal.find({ package: FUND_PACKAGE.BUNDLE, isActive: true }).populate({
    path: "bundleConstituents.fundId",
    select: "-_id -__v -createdAt -updatedAt -fundName ",
    populate: {
      path: "amcId",
      select: "name code image -_id"
    }
  }).select("-__v -createdAt -updatedAt").lean();
  return funds;
}
async function getFundsByIds(fundIds) {
  const funds = await mutualFundMasterModal.find({ _id: { $in: fundIds } }).select("-__v -createdAt -updatedAt").lean();
  return funds;
}
async function getFundByISIN(isin) {
  if (!isin) return null;
  const iso = isin.toUpperCase();
  const fund = await mutualFundMasterModal.findOne({ isin: iso }).select("-__v -createdAt -updatedAt").lean();
  return fund;
}
async function getIndividualFunds() {
  const fund = await mutualFundMasterModal.find({ package: FUND_PACKAGE.INDIVIDUAL }).select("-__v -createdAt -updatedAt").lean();
  return fund;
}

// src/models/investormasters/holdingsmaster.ts
var import_http_status4 = __toESM(require("http-status"));
var mongoose8 = db_default.getInstance();
var ObjectId4 = mongoose8.Types.ObjectId;
var HoldingsMasterSchema = new mongoose8.Schema({
  investorId: { type: ObjectId4, ref: constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, index: true },
  fundId: { type: ObjectId4, ref: constants_default.RELATIONAL_DB_NAMES.FUNDS, index: true },
  folios: [{
    folioNumber: { type: String },
    amount: { type: Number }
  }],
  // Aggregated Data
  totalUnits: { type: Number, default: 0 },
  investedAmount: { type: Number, default: 0 },
  // Sum of all BUY amounts - SELL amounts
  averageNav: { type: Number, default: 0 },
  lastUpdatedDate: Date
}, { timestamps: true });
var holdingsMasterModal = mongoose8.model(constants_default.RELATIONAL_DB_NAMES.HOLDINGS, HoldingsMasterSchema);
var addToHolding = async (investorId, fundId, amount, units) => {
  const invId = db_default.getObjectId(investorId);
  const fId = db_default.getObjectId(fundId);
  const update = { $inc: { investedAmount: amount } };
  if (typeof units === "number") update.$inc.totalUnits = units;
  const res = await holdingsMasterModal.findOneAndUpdate(
    { investorId: invId, fundId: fId },
    update,
    { upsert: true, new: true }
  );
  return res;
};
var removeFromHolding = async (investorId, fundId, amount, units) => {
  const invId = db_default.getObjectId(investorId);
  const fId = db_default.getObjectId(fundId);
  const update = { $inc: { investedAmount: -Math.abs(amount) } };
  if (typeof units === "number") update.$inc.totalUnits = -Math.abs(units);
  const res = await holdingsMasterModal.findOneAndUpdate(
    { investorId: invId, fundId: fId },
    update,
    { new: true }
  );
  if (res) {
    const invested = res.investedAmount ?? 0;
    const totalUnits = res.totalUnits ?? 0;
    if (invested <= 0 && totalUnits <= 0) {
      return await deleteHolding(investorId, fundId);
    }
  }
  return res;
};
var deleteHolding = async (investorId, fundId) => {
  const invId = db_default.getObjectId(investorId);
  const fId = db_default.getObjectId(fundId);
  return await holdingsMasterModal.findOneAndDelete({ investorId: invId, fundId: fId });
};
var getHoldingsByInvestorId = async (investorId) => {
  let holdings = await holdingsMasterModal.find({ investorId: db_default.getObjectId(investorId) }).populate({
    path: "fundId",
    populate: {
      path: "amcId"
    }
  });
  return holdings;
};
var updateHoldingsFolio = async (fundId, investorId, folio, amount) => {
  let holdings = await holdingsMasterModal.findOneAndUpdate(
    { fundId: db_default.getObjectId(fundId), investorId: db_default.getObjectId(investorId) },
    {
      $push: {
        folios: {
          folioNumber: folio,
          amount
        }
      }
    },
    { new: true, upsert: true }
  );
};
var getTotalInvestmentByInvestorIds = async (investorIds, group = false) => {
  const pipeline = [
    {
      $match: {
        investorId: { $in: investorIds }
      }
    },
    {
      $group: {
        _id: group ? "$investorId" : null,
        totalInvested: { $sum: "$investedAmount" },
        totalFunds: { $count: {} }
      }
    },
    {
      $project: {
        _id: 0,
        investorId: group ? "$_id" : { $literal: "TOTAL" },
        totalInvested: 1,
        totalFunds: 1
      }
    }
  ];
  const results = await holdingsMasterModal.aggregate(pipeline);
  if (!group) {
    return results.length > 0 ? results[0] : { totalInvested: 0, totalFunds: 0 };
  }
  return results;
};
async function isFolioLinkedToGoal(folioNumber, fundId, investorId) {
  if (!folioNumber) return false;
  const txs = await transactionmaster_default.find({
    folioNumber,
    fundId: db_default.getObjectId(fundId),
    investorId: db_default.getObjectId(investorId)
  }).lean();
  if (txs.length === 0) return false;
  const orderIds = txs.map((tx) => tx.orderId);
  const linkedOrder = await ordermaster_default.findOne({
    _id: { $in: orderIds },
    isLinkedToGoal: true
  }).lean();
  return !!linkedOrder;
}
async function allocateRedemptionAcrossFolios(investorId, fundId, requestedAmount) {
  const holding = await holdingsMasterModal.findOne({ investorId: db_default.getObjectId(investorId), fundId: db_default.getObjectId(fundId) }).lean();
  if (!holding || !holding.folios) return [];
  let remainingToRedeem = requestedAmount;
  const allocation = [];
  for (const folio of holding.folios) {
    if (remainingToRedeem <= 0) break;
    const availableInFolio = folio?.amount || 0;
    if (availableInFolio > 0) {
      const isLinked = await isFolioLinkedToGoal(folio.folioNumber || "", fundId, investorId);
      if (isLinked) {
        continue;
      }
      const amountFromThisFolio = Math.min(availableInFolio, remainingToRedeem);
      allocation.push({
        folioNumber: folio.folioNumber,
        amountToRedeem: amountFromThisFolio
      });
      remainingToRedeem -= amountFromThisFolio;
    }
  }
  if (remainingToRedeem > 0) {
    throw new AppError("Insufficient unrestricted balance. The requested amount cannot be redeemed as it is linked to a goal.", import_http_status4.default.BAD_REQUEST);
  }
  return allocation;
}

// src/utils/util.ts
async function InitializeServer() {
  try {
    StartWorker();
  } catch (error) {
    if (error.response) {
      logger.error(error.response.data && error.response.data.error ? error.response.data.error : "");
      logger.error(error.response.status);
    } else if (error.request) {
      logger.error("No response received from server");
    } else {
      logger.error("Error details:", error.message);
    }
  }
}
function formatISODate(date) {
  return date.toISOString().split("T")[0];
}
function isMinor(dateOfBirth) {
  const dob = typeof dateOfBirth === "string" ? new Date(dateOfBirth) : dateOfBirth;
  if (!(dob instanceof Date) || isNaN(dob.getTime())) return false;
  const today = /* @__PURE__ */ new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || monthDiff === 0 && today.getDate() < dob.getDate()) {
    age -= 1;
  }
  return age < 18;
}
var getClientIpFromRequest = (req) => {
  const headers = req.headers;
  let ip = headers["x-forwarded-for"] || headers["x-real-ip"] || headers["cf-connecting-ip"] || req.socket?.remoteAddress;
  if (!ip && "connection" in req) {
    ip = req.connection?.remoteAddress;
  }
  if (Array.isArray(ip)) {
    ip = ip[0];
  }
  if (!ip) return void 0;
  if (typeof ip === "string" && ip.startsWith("::ffff:")) {
    ip = ip.replace("::ffff:", "");
  }
  return ip;
};
var generateClientId = () => {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const nanoid3 = (0, import_nanoid2.customAlphabet)(alphabet, 12);
  const id = nanoid3();
  const parts = id.match(/.{1,4}/g);
  return `FIN-${parts?.join("-")}`;
};
var calibrateSIP = async (planId) => {
  try {
    logger.info(`Starting calibration for SIP plan: ${planId}`);
    const planRes = await FintechPrimitivesServiceClient.get(`/v2/mf_purchase_plans/${planId}`);
    const remotePlan = planRes.data;
    if (!remotePlan) {
      logger.error(`Plan ${planId} not found in third party`);
      return;
    }
    const parentOrder = await ordermaster_default.findOne({ mfPurchasePlanReferenceId: planId });
    if (!parentOrder) {
      logger.error(`Parent SIP Order ${planId} not found in local database`);
      return;
    }
    let mappedParentStatus = remotePlan.state;
    if (remotePlan.state === "activated") mappedParentStatus = ORDER_STATUS.CONFIRMED;
    else if (remotePlan.state === "review_completed") mappedParentStatus = ORDER_STATUS.PENDING;
    else if (remotePlan.state === "completed") mappedParentStatus = ORDER_STATUS.SUCCESSFUL;
    const sipUpdateObj = {
      transactionPlanStatus: remotePlan.state,
      status: mappedParentStatus,
      "sipDetails.isActive": remotePlan.state === "activated" || remotePlan.state === TRANSACTION_PLAN_STATUS.ACTIVE,
      "sipDetails.activationDate": remotePlan.activated_at,
      "sipDetails.nextInstallmentDate": remotePlan.next_installment_date,
      "sipDetails.lastInstallmentDate": remotePlan.previous_installment_date,
      "sipDetails.filledInstallments": remotePlan.number_of_installments - remotePlan.remaining_installments,
      "sipDetails.totalInstallments": remotePlan.number_of_installments
    };
    await ordermaster_default.updateOne({ _id: parentOrder._id }, sipUpdateObj);
    const purchasesRes = await FintechPrimitivesServiceClient.get(`/v2/mf_purchases?plan=${planId}`);
    let remotePurchases = purchasesRes.data;
    if (remotePurchases && !Array.isArray(remotePurchases)) {
      if (Array.isArray(remotePurchases.data)) remotePurchases = remotePurchases.data;
      else if (Array.isArray(remotePurchases.results)) remotePurchases = remotePurchases.results;
    }
    if (!Array.isArray(remotePurchases)) {
      logger.info(`No purchases found for SIP plan: ${planId}`);
      return;
    }
    const remotePurchaseIds = remotePurchases.map((p) => p.id);
    const localTransactions = await transactionmaster_default.find({ mfPurchaseReferenceId: { $in: remotePurchaseIds } });
    const localTxMap = new Map(localTransactions.map((tx) => [tx.mfPurchaseReferenceId, tx]));
    const orderOps = [];
    const txOps = [];
    const postEffects = [];
    for (const remotePurchase of remotePurchases) {
      const existingTx = localTxMap.get(remotePurchase.id);
      const remoteStatus = remotePurchase.state;
      let mappedTxStatus = TRANSACTION_STATUS.PENDING;
      if (remoteStatus === ORDER_STATUS.SUCCESSFUL) mappedTxStatus = TRANSACTION_STATUS.SUCCESS;
      else if (remoteStatus === ORDER_STATUS.FAILED) mappedTxStatus = TRANSACTION_STATUS.FAILED;
      else if (remoteStatus === ORDER_STATUS.CANCELLED) mappedTxStatus = TRANSACTION_STATUS.CANCELLED;
      const fund = await getFundByISIN(remotePurchase.scheme);
      if (!existingTx) {
        logger.info(`Syncing missing purchase record: ${remotePurchase.id}`);
        const childOrderData = {
          investorId: parentOrder.investorId,
          orderType: ORDER_TYPE.LUMPSUM,
          totalAmount: remotePurchase.amount,
          status: remoteStatus,
          // Exact string from third party: "successful", "pending", etc.
          isSIPPlanOrder: true,
          sipPlanOrderId: parentOrder._id,
          goalId: parentOrder.goalId,
          isLinkedToGoal: parentOrder.isLinkedToGoal,
          placedAt: remotePurchase.created_at,
          items: [{ fundId: fund?._id, amount: remotePurchase.amount }]
        };
        const newOrderId = new ordermaster_default.base.Types.ObjectId();
        orderOps.push({
          insertOne: {
            document: { ...childOrderData, _id: newOrderId }
          }
        });
        const newTxData = {
          orderId: newOrderId,
          investorId: parentOrder.investorId,
          fundId: fund?._id,
          mfPurchaseReferenceId: remotePurchase.id,
          mfPurchaseOldReferenceId: remotePurchase.old_id,
          transactionType: TRANSACTION_TYPE.BUY,
          amount: remotePurchase.amount,
          status: mappedTxStatus,
          placedAt: remotePurchase.created_at,
          folioNumber: remotePurchase.folio_number
        };
        txOps.push({
          insertOne: {
            document: newTxData
          }
        });
        if (remoteStatus === ORDER_STATUS.SUCCESSFUL) {
          postEffects.push({
            investorId: parentOrder.investorId,
            fundId: fund?._id,
            amount: remotePurchase.amount,
            goalId: parentOrder.isLinkedToGoal ? parentOrder.goalId : null,
            folioNumber: remotePurchase.folio_number,
            isin: remotePurchase.scheme
          });
        }
      } else {
        if (existingTx.status !== mappedTxStatus || existingTx.mfPurchaseOldReferenceId !== remotePurchase.old_id) {
          logger.info(`Correcting record for purchase: ${remotePurchase.id}`);
          txOps.push({
            updateOne: {
              filter: { _id: existingTx._id },
              update: {
                status: mappedTxStatus,
                folioNumber: remotePurchase.folio_number,
                mfPurchaseOldReferenceId: remotePurchase.old_id
              }
            }
          });
          orderOps.push({
            updateOne: {
              filter: { _id: existingTx.orderId },
              update: { status: remoteStatus }
            }
          });
          if (remoteStatus === ORDER_STATUS.SUCCESSFUL && existingTx.status !== TRANSACTION_STATUS.SUCCESS) {
            postEffects.push({
              investorId: existingTx.investorId,
              fundId: existingTx.fundId,
              amount: remotePurchase.amount,
              goalId: parentOrder.isLinkedToGoal ? parentOrder.goalId : null,
              folioNumber: remotePurchase.folio_number,
              isin: remotePurchase.scheme
            });
          }
        }
      }
    }
    if (orderOps.length > 0) await ordermaster_default.bulkWrite(orderOps);
    if (txOps.length > 0) await transactionmaster_default.bulkWrite(txOps);
    for (const effect of postEffects) {
      try {
        if (effect.goalId) {
          await increaseGoalCurrentAmount(String(effect.goalId), Number(effect.amount));
        }
        await addToHolding(String(effect.investorId), String(effect.fundId), Number(effect.amount), 0);
        await updateHoldingsFolio(String(effect.fundId), String(effect.investorId), effect.folioNumber, effect.amount);
      } catch (err) {
        logger.error(`Error applying post-sync effects for purchase: ${effect.isin}`, err);
      }
    }
    logger.info(`Calibration completed for SIP plan: ${planId}`);
  } catch (error) {
    logger.error(`Calibration failed for SIP plan: ${planId}`, error);
  }
};

// src/models/users.ts
var mongoose9 = db_default.getInstance();
var STATUS_VALUES = Object.values(USER_MEMBER_STATUS);
var ObjectId5 = mongoose9.Schema.Types.ObjectId;
var UserSchema = new mongoose9.Schema({
  clientId: { type: String, unique: true, index: true, default: generateClientId },
  userName: { type: String, required: true },
  profileImage: { type: ObjectId5, ref: constants_default.RELATIONAL_DB_NAMES.MEDIA },
  email: { type: String, required: true },
  status: { type: String, enum: STATUS_VALUES, default: USER_MEMBER_STATUS.ACTIVE }
}, { timestamps: true });
UserSchema.plugin(import_mongoose_paginate_v26.default);
var UserModal = mongoose9.model(constants_default.RELATIONAL_DB_NAMES.USERS, UserSchema);
var users_default = UserModal;
var createUser = async (user) => {
  let _user = await UserModal.create(user);
  return _user;
};
var getUserByEmail = async (email) => {
  let user = await UserModal.findOne({ email });
  return user;
};
var getAllUsers = async () => {
  let user = await UserModal.find();
  return user;
};
var getUserInfoById = async (_id) => {
  let user = await UserModal.findOne({ _id: db_default.getObjectId(_id) });
  return user;
};
var updateUserById = async (_id, user) => {
  let _user = await UserModal.findByIdAndUpdate(_id, user, { new: true });
  return _user;
};
var CreateUserValidateSchema = import_zod4.z.object({
  body: import_zod4.z.object({
    firstName: import_zod4.z.string().min(2, "Please provide a valid first name."),
    lastName: import_zod4.z.string().min(2, "Please provide a valid last name."),
    email: import_zod4.z.string().email("Please provide a valid email format."),
    mobileNumber: import_zod4.z.string().min(10, "Please provide a valid mobile number."),
    birthday: import_zod4.z.string().min(10, "Please provide a valid birthday."),
    gender: import_zod4.z.string().refine((v) => Object.values(GENDER).includes(v), { message: "Please provide a valid gender." }),
    employmentStatus: import_zod4.z.string().min(2, "Please provide a valid employment status."),
    occupation: import_zod4.z.string().min(2, "Please provide a valid occupation."),
    wealthSource: import_zod4.z.string().min(2, "Please provide a valid wealth source."),
    annualIncome: import_zod4.z.string().min(2, "Please provide a valid annual income."),
    politicallyExposed: import_zod4.z.string().min(2, "Please provide a valid politically exposed status."),
    investingExperience: import_zod4.z.string().min(2, "Please provide a valid investing experience."),
    investingTimeline: import_zod4.z.string().min(2, "Please provide a valid investing timeline."),
    riskTolerance: import_zod4.z.string().min(2, "Please provide a valid risk tolerance."),
    pan: import_zod4.z.string().min(10, "Please provide a valid PAN number."),
    aadhaarLastFour: import_zod4.z.string().length(4, "Please provide the last four digits of your Aadhaar number."),
    password: PASSWORD_VALIDATION
  }),
  query: import_zod4.z.object({}).optional(),
  params: import_zod4.z.object({}).optional()
});

// src/utils/password.ts
var import_bcrypt = __toESM(require("bcrypt"));
var import_util3 = require("util");
var hashPassword = async (password) => {
  const salt = await import_bcrypt.default.genSalt(10);
  let hasedPassword = await import_bcrypt.default.hash(password, salt);
  return hasedPassword;
};
var compareAsync = (0, import_util3.promisify)(import_bcrypt.default.compare);
var comparePassword = async (plain, hashed) => {
  try {
    const isMatch = await compareAsync(plain, hashed);
    return isMatch;
  } catch (error) {
    throw error;
  }
};

// src/models/authorisationmanagement.ts
var import_zod5 = __toESM(require("zod"));
var mongoose10 = db_default.getInstance();
var AuthorisationSchema = new mongoose10.Schema({
  userId: { type: String, required: true },
  password: { type: String, required: true },
  profileId: { type: String, ref: constants_default.RELATIONAL_DB_NAMES.PROFILES },
  refereshToken: { type: String },
  userType: { type: String, enum: [constants_default.RELATIONAL_DB_NAMES.USERS, constants_default.RELATIONAL_DB_NAMES.MEMBERS], required: true },
  userInfo: { type: mongoose10.Schema.Types.ObjectId, refPath: "userType", required: true }
}, { timestamps: true });
AuthorisationSchema.pre("save", async function save(next) {
  var user = this;
  if (!user.isModified("password")) return next();
  try {
    user.password = await hashPassword(user.password);
    return next();
  } catch (error) {
    return next(error);
  }
});
var authorisationModal = mongoose10.model("authorisation", AuthorisationSchema);
var createAuthorisation = async (values) => {
  let authorisation = await authorisationModal.create(values);
  return authorisation;
};
var getByUserID = async (userId) => {
  let user = await authorisationModal.findOne({ userId }).populate("userInfo");
  return user;
};
var getUserInfoByAuthId = async (_id) => {
  let user = await authorisationModal.findOne({ _id }).populate("userInfo").select("-__v -createdAt -updatedAt -_id -password -refereshToken -userId -profileId");
  return user;
};
var LoginValidateSchema = import_zod5.default.object({
  body: import_zod5.default.object({
    userId: import_zod5.default.string().min(5, "Please provide valid Username.").refine((val) => val.trim().length > 0, "Username cannot be empty or whitespace only."),
    password: PASSWORD_VALIDATION
  }),
  query: import_zod5.default.object({}).optional(),
  params: import_zod5.default.object({}).optional()
});

// src/models/profile.ts
var import_mongoose_paginate_v27 = __toESM(require("mongoose-paginate-v2"));
var mongoose11 = db_default.getInstance();
var ProfileSchema = new mongoose11.Schema({
  profile: { type: String, required: true },
  active: { type: Boolean, default: true },
  roles: { type: Array, required: true }
}, { timestamps: true });
ProfileSchema.plugin(import_mongoose_paginate_v27.default);
var ProfileModal = mongoose11.model(constants_default.RELATIONAL_DB_NAMES.PROFILES, ProfileSchema);
var createProfile = async (profile) => {
  let _profile = await ProfileModal.create(profile);
  return _profile;
};

// src/controller/users.ts
var import_http_status5 = __toESM(require("http-status"));

// src/constants/profile.ts
var CONTROLLER = "controller";
var MODIFIER = "modifier";
var VIEWER = "viewer";
var ADMIN_PROFILE = {
  profile: "admin",
  roles: [CONTROLLER, MODIFIER, VIEWER]
};
var MEMBER = {
  profile: "member",
  roles: [VIEWER]
};
var profile_default = { ADMIN_PROFILE, MEMBER };

// src/utils/investment/investor-profile.ts
async function createInvestorProfile(payload) {
  try {
    console.log(payload);
    const res = await FintechPrimitivesServiceClient.post(
      fintech_primitives_default.ENDPOINTS.CREATE_INVESTOR_PROFILE,
      { ...payload }
    );
    console.log("Response from creating investor profile:", res?.data);
    if (res && res.data) {
      return res.data;
    }
  } catch (error) {
    console.error("Error creating investor profile:", error.response?.data || error.message || error, error.response?.data?.error?.errors);
    throw new Error("Failed to create investor profile");
  }
}

// src/utils/investment/email-addresses.ts
async function createEmailAddress(payload) {
  const res = await FintechPrimitivesServiceClient.post(
    fintech_primitives_default.ENDPOINTS.CREATE_EMAIL_ADDRESS,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating email address");
}

// src/utils/investment/phone-numbers.ts
async function createPhoneNumber(payload) {
  const res = await FintechPrimitivesServiceClient.post(
    fintech_primitives_default.ENDPOINTS.CREATE_PHONE_NUMBER,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating phone number");
}

// src/models/members.ts
var import_mongoose_paginate_v28 = __toESM(require("mongoose-paginate-v2"));
var import_zod6 = require("zod");
var mongoose12 = db_default.getInstance();
var STATUS_VALUES2 = Object.values(USER_MEMBER_STATUS);
var MembersSchema = new mongoose12.Schema({
  clientId: { type: String, required: true, index: true },
  userName: { type: String, required: true },
  profileImage: { type: String },
  email: { type: String },
  parentId: { type: mongoose12.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.USERS },
  status: {
    type: String,
    enum: STATUS_VALUES2,
    default: USER_MEMBER_STATUS.ACTIVE
  }
}, { timestamps: true });
MembersSchema.plugin(import_mongoose_paginate_v28.default);
var MembersModal = mongoose12.model(constants_default.RELATIONAL_DB_NAMES.MEMBERS, MembersSchema);
var members_default = MembersModal;
var createMember = async (member) => {
  let user = await getUserInfoById(member.parentId);
  member.clientId = user ? user.clientId : "";
  let _member = await MembersModal.create(member);
  return _member;
};
var getAllMembersByParentId = async (parentId) => {
  let members = await MembersModal.find({ parentId }).select("-__v -createdAt -updatedAt -parentId");
  return members;
};
var getMemberInfoById = async (_id) => {
  let member = await MembersModal.findOne({ _id: db_default.getObjectId(_id) });
  return member;
};
var updateMemberById = async (_id, member) => {
  let _member = await MembersModal.findByIdAndUpdate(_id, member, { new: true });
  return _member;
};
var CreateMemberValidateSchema = import_zod6.z.object({
  body: import_zod6.z.object({
    firstName: import_zod6.z.string().min(2, "Please provide a valid first name."),
    lastName: import_zod6.z.string().min(2, "Please provide a valid last name."),
    birthday: import_zod6.z.string().min(10, "Please provide a valid birthday."),
    gender: import_zod6.z.string().refine((v) => Object.values(GENDER).includes(v), { message: "Please provide a valid gender." }),
    pan: import_zod6.z.string().min(10, "Please provide a valid PAN number."),
    aadhaarLastFour: import_zod6.z.string().length(4, "Please provide the last four digits of your Aadhaar number."),
    politicallyExposed: import_zod6.z.string().min(0, "Please provide a valid politically exposed."),
    employmentStatus: import_zod6.z.string().min(0, "Please provide a valid employment status."),
    occupation: import_zod6.z.string().min(0, "Please provide a valid occupation."),
    wealthSource: import_zod6.z.string().min(0, "Please provide a valid wealth source."),
    annualIncome: import_zod6.z.string().min(0, "Please provide a valid annual income."),
    nominee: import_zod6.z.object({
      name: import_zod6.z.string().min(0, "Please provide a valid name.").optional(),
      relationship: import_zod6.z.string().min(0, "Please provide a valid relationship.").optional(),
      dateOfBirth: import_zod6.z.string().min(0, "Please provide a valid date of birth.").optional(),
      pan: import_zod6.z.string().min(0, "Please provide a valid PAN number.").optional(),
      guardianName: import_zod6.z.string().min(0, "Please provide a valid guardian name.").optional(),
      guardianPan: import_zod6.z.string().min(0, "Please provide a valid guardian PAN number.").optional()
    }).optional()
  }),
  query: import_zod6.z.object({}).optional(),
  params: import_zod6.z.object({}).optional()
});

// src/models/investormasters/investorprofilemaster.ts
var mongoose13 = db_default.getInstance();
var InvestorProfileSchema = new mongoose13.Schema({
  investorProfileId: { type: String, required: false, unique: true },
  investoryType: { type: String, required: false, default: INVESTOR_TYPE },
  taxStatus: { type: String, required: false, enum: Object.values(TAX_STATUS), default: TAX_STATUS.RESIDENT_INDIVIDUAL },
  isMinor: { type: Boolean, required: false, default: false },
  name: { type: String, required: true },
  dateOfBirth: { type: Date, required: true, set: (d) => d instanceof Date ? formatISODate(d) : d },
  userType: { type: String, enum: [constants_default.RELATIONAL_DB_NAMES.USERS, constants_default.RELATIONAL_DB_NAMES.MEMBERS], required: true },
  userInfo: { type: mongoose13.Schema.Types.ObjectId, refPath: "userType", required: true },
  occupation: { type: String, required: false, enum: Object.values(OCCUPATION) },
  pan: { type: String, required: false },
  guardianName: { type: String, required: false },
  guardianDateOfBirth: { type: String, required: false },
  guardianPan: { type: String, required: false },
  countryOfBirth: { type: String, required: false },
  placeOfBirth: { type: String, required: false },
  investingTimeline: { type: String, required: false, enum: Object.values(INVESTING_TIME_LINE) },
  riskTolerance: { type: String, required: false, enum: Object.values(RISK_TOLERANCE) },
  investingExperience: { type: String, required: false, enum: Object.values(INVESTING_EXPERIENCE) },
  employmentStatus: { type: String, required: false, enum: Object.values(EMPLOYMENT_STATUS) },
  sourceOfWealth: { type: String, required: false, enum: Object.values(WEALTH_SOURCE) },
  incomeSlab: { type: String, required: false, enum: Object.values(INCOME_SLAB) },
  useDefaultTaxResidences: { type: Boolean, required: false },
  politicallyExposed: { type: String, required: false, enum: Object.values(POLITICALLY_EXPOSED) },
  ipAddress: { type: String, required: false },
  isPANVerified: { type: Boolean, required: false, default: false },
  isBankAccountVerified: { type: Boolean, required: false, default: false },
  isKycVerified: { type: Boolean, required: false, default: false },
  nominee1: {
    relatedPartyId: { type: mongoose13.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.RELATED_PARTIES },
    share: { type: Number, required: false }
  },
  nominee2: {
    relatedPartyId: { type: mongoose13.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.RELATED_PARTIES },
    share: { type: Number, required: false }
  },
  nominee3: {
    relatedPartyId: { type: mongoose13.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.RELATED_PARTIES },
    share: { type: Number, required: false }
  },
  profilePhoto: { type: mongoose13.Schema.Types.ObjectId, ref: constants_default.RELATIONAL_DB_NAMES.MEDIA, required: false }
}, { timestamps: true });
var investorProfileModal = mongoose13.model(constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, InvestorProfileSchema);
var investorprofilemaster_default = investorProfileModal;
var createProfile2 = async (profileObj) => {
  let profile = await investorProfileModal.create(profileObj);
  return profile;
};
var getProfileByUserId = async (userId) => {
  let profile = await investorProfileModal.findOne({ userInfo: db_default.getObjectId(userId) });
  return profile;
};
var getProfileById = async (id) => {
  let profile = await investorProfileModal.findOne({ _id: db_default.getObjectId(id) });
  return profile;
};
var getInvestorProfilesByClientId = async (clientId) => {
  let users = await users_default.find({ clientId });
  let userIds = users.map((user) => user._id);
  let members = await members_default.find({ clientId });
  let memberIds = members.map((member) => member._id);
  let investorProfileIds = [userIds, memberIds].flat();
  let investorProfiles = await investorProfileModal.find({ userInfo: { $in: investorProfileIds } }).populate({
    path: "userInfo",
    populate: {
      path: "profileImage"
    }
  });
  return investorProfiles;
};
var getInvestorProfiles = async (id) => {
  let user = await users_default.findOne({ _id: id });
  let members = await members_default.find({ parentId: id });
  let investorIds = [user ? user._id : null, ...members.map((member) => member._id)].filter((val) => val !== null);
  let investors = await investorProfileModal.find({ userInfo: { $in: investorIds } }).populate({ path: "userInfo" });
  return [...investors];
};
var updateProfileById = async (id, updateObj) => {
  let profile = await investorProfileModal.findByIdAndUpdate(id, updateObj, { new: true });
  return profile;
};

// src/models/investormasters/emailmaster.ts
var mongoose14 = db_default.getInstance();
var EmailMasterSchema = new mongoose14.Schema({
  emailMasterId: { type: String, required: false, unique: true },
  investorProfileId: { type: mongoose14.Schema.Types.ObjectId, required: true },
  email: { type: String, required: true },
  isVerified: { type: Boolean, required: false, default: false },
  isPrimary: { type: Boolean, required: false, default: false },
  belongsTo: { type: String, required: false, enum: Object.values(BELONGS_TO) }
}, { timestamps: true });
var emailMasterModal = mongoose14.model("email", EmailMasterSchema);
var emailmaster_default = emailMasterModal;
var createEmailMaster = async (emailMasterObj) => {
  let emailMaster = await emailMasterModal.create(emailMasterObj);
  return emailMaster;
};
var getEmailMasterById = async (id) => {
  let IdObj = db_default.getObjectId(id);
  let emailMaster = await emailMasterModal.findOne({ _id: IdObj });
  return emailMaster;
};
var getAllEmails = async () => {
  let emailMasters = await emailMasterModal.find();
  return emailMasters;
};
var getOneEmailMasterByInvestorId = async (id) => {
  let IdObj = db_default.getObjectId(id);
  let emailMaster = await emailMasterModal.findOne({ investorProfileId: IdObj });
  return emailMaster;
};
var deleteEmailById = async (emailId) => {
  return await emailMasterModal.findByIdAndDelete(emailId);
};
var setPrimaryEmailById = async (investorProfileId, emailId) => {
  await emailMasterModal.updateMany(
    { investorProfileId: db_default.getObjectId(investorProfileId) },
    { $set: { isPrimary: false } }
  );
  await emailMasterModal.findByIdAndUpdate(emailId, { $set: { isPrimary: true } });
};

// src/models/investormasters/phonenumbermaster.ts
var mongoose15 = db_default.getInstance();
var PhoneNumberMasterSchema = new mongoose15.Schema({
  phoneNumberMasterId: { type: String, required: false, unique: true },
  investorProfileId: { type: mongoose15.Schema.Types.ObjectId, required: true },
  phoneNumber: { type: String, required: true },
  isd: { type: String, required: true, default: DEFAULT_ISD },
  isVerified: { type: Boolean, required: false, default: false },
  isPrimary: { type: Boolean, required: false, default: false },
  belongsTo: { type: String, required: false, enum: Object.values(BELONGS_TO) }
}, { timestamps: true });
var phoneNumberMasterModal = mongoose15.model("phonenumber", PhoneNumberMasterSchema);
var phonenumbermaster_default = phoneNumberMasterModal;
var createPhoneNumberMaster = async (phoneNumberMasterObj) => {
  let phoneNumberMaster = await phoneNumberMasterModal.create(phoneNumberMasterObj);
  return phoneNumberMaster;
};
var getPhoneNumberMasterById = async (id) => {
  let IdObj = db_default.getObjectId(id);
  let phoneNumberMaster = await phoneNumberMasterModal.findOne({ _id: IdObj });
  return phoneNumberMaster;
};
var getAllPhoneNumbers = async () => {
  let phoneNumberMasters = await phoneNumberMasterModal.find();
  return phoneNumberMasters;
};
var getOnePhoneNumberMasterByInvestorProfileId = async (investorProfileId) => {
  let IdObj = db_default.getObjectId(investorProfileId);
  let phoneNumberMaster = await phoneNumberMasterModal.findOne({ investorProfileId: IdObj });
  return phoneNumberMaster;
};
var deletePhoneById = async (phoneId) => {
  return await phoneNumberMasterModal.findByIdAndDelete(phoneId);
};
var setPrimaryPhoneById = async (investorProfileId, phoneId) => {
  await phoneNumberMasterModal.updateMany(
    { investorProfileId: db_default.getObjectId(investorProfileId) },
    { $set: { isPrimary: false } }
  );
  await phoneNumberMasterModal.findByIdAndUpdate(phoneId, { $set: { isPrimary: true } });
};

// src/utils/investment/addresses.ts
async function createAddress(payload) {
  const res = await FintechPrimitivesServiceClient.post(
    fintech_primitives_default.ENDPOINTS.CREATE_ADDRESS,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating address");
}

// src/models/investormasters/addressmaster.ts
var import_zod7 = __toESM(require("zod"));
var mongoose16 = db_default.getInstance();
var AddressMasterSchema = new mongoose16.Schema({
  addressMasterId: { type: String, required: false, unique: true },
  investorProfileId: { type: mongoose16.Schema.Types.ObjectId, required: true },
  addressLine1: { type: String, required: true },
  addressLine2: { type: String, required: false },
  addressLine3: { type: String, required: false },
  city: { type: String, required: true },
  state: { type: String, required: true },
  country: { type: String, required: true },
  countryCode: { type: String, required: true },
  postalCode: { type: String, required: true },
  natureOfAddress: { type: String, required: false, enum: Object.values(NATURE_OF_ADDRESS) },
  isVerified: { type: Boolean, required: false, default: false }
}, { timestamps: true });
var addressMasterModal = mongoose16.model("address", AddressMasterSchema);
var addressmaster_default = addressMasterModal;
var CreateAddressValidateSchema = import_zod7.default.object({
  body: import_zod7.default.object({
    investorprofileId: import_zod7.default.string().min(2, "Please provide a valid investor profile ID."),
    addressObj: import_zod7.default.object({
      addressLine1: import_zod7.default.string().min(2, "Please provide a valid address line 1."),
      addressLine2: import_zod7.default.string().optional(),
      city: import_zod7.default.string().min(2, "Please provide a valid city."),
      state: import_zod7.default.string().min(2, "Please provide a valid state."),
      country: import_zod7.default.string().min(2, "Please provide a valid country."),
      countryCode: import_zod7.default.string().min(2, "Please provide a valid country code."),
      postalCode: import_zod7.default.string().min(2, "Please provide a valid postal code."),
      natureOfAddress: import_zod7.default.string().optional()
    })
  }),
  query: import_zod7.default.object({}).optional(),
  params: import_zod7.default.object({}).optional()
});
var createAddressesMaster = async (payload) => {
  const address = await addressMasterModal.create(payload);
  return address;
};
var getAllAddresses = async () => {
  const addresses = await addressMasterModal.find({}).lean();
  return addresses;
};
var getOneAddressByProfileId = async (investorProfileId) => {
  const IdObj = db_default.getObjectId(investorProfileId);
  const address = await addressMasterModal.findOne({ investorProfileId: IdObj }).lean();
  return address;
};

// src/models/investormasters/relatedparties.ts
var mongoose17 = db_default.getInstance();
var RelatedPartiesSchema = new mongoose17.Schema({
  relatedPartyId: { type: String, required: false, unique: true },
  investorProfileId: { type: mongoose17.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true },
  relationship: { type: String, required: true, enum: Object.values(RELATIONSHIP) },
  dateOfBirth: { type: Date, required: false },
  pan: { type: String, required: false },
  guardianName: { type: String, required: false },
  guardianPan: { type: String, required: false }
}, { timestamps: true });
var relatedPartiesModal = mongoose17.model(constants_default.RELATIONAL_DB_NAMES.RELATED_PARTIES, RelatedPartiesSchema);

// src/models/investormasters/investmentaccountmaster.ts
var mongoose18 = db_default.getInstance();
var InvestmentAccountMasterSchema = new mongoose18.Schema({
  investaccountMasterId: { type: String, required: false, unique: true },
  investorProfileId: { type: mongoose18.Schema.Types.ObjectId, required: true },
  holdingPattern: { type: String, required: false, default: INVESTOR_HOLDING_TYPE.SINGLE, enum: Object.values(INVESTOR_HOLDING_TYPE) },
  folioDefaults: {
    communicationAddress: { type: String, required: false },
    communicationEmail: { type: String, required: false },
    communicationPhone: { type: String, required: false },
    payoutBankAccount: { type: String, required: false }
  }
}, { timestamps: true });
var InvestmentAccountMaster = mongoose18.model(constants_default.RELATIONAL_DB_NAMES.INVESTMENT_ACCOUNT, InvestmentAccountMasterSchema);
var createInvestmentAccountMaster = async (investmentAccountObj) => {
  let investmentAccount = await InvestmentAccountMaster.create(investmentAccountObj);
  return investmentAccount;
};
var getInvestmentAccountByInvestorProfile = async (investorProfileId) => {
  let investmentAccounts = await InvestmentAccountMaster.findOne({ investorProfileId });
  return investmentAccounts;
};
var getInvestmentAccountsByInvestorProfileIds = async (investorProfileIds) => {
  let objIds = investorProfileIds.map((id) => db_default.getObjectId(id));
  let investmentAccounts = await InvestmentAccountMaster.find({ investorProfileId: { $in: objIds } });
  return investmentAccounts;
};
var updateInvestmentAccountMaster = async (id, updateObj) => {
  let updated = await InvestmentAccountMaster.findOneAndUpdate({ _id: id }, { $set: updateObj }, { new: true });
  return updated;
};

// src/models/investormasters/bankaccountmaster.ts
var import_zod8 = __toESM(require("zod"));
var mongoose19 = db_default.getInstance();
var BankAccountMasterSchema = new mongoose19.Schema({
  bankAccountMasterId: { type: String, required: false, unique: true },
  oldBankAccountMasterId: { type: Number, required: false },
  investorProfileId: { type: mongoose19.Schema.Types.ObjectId, required: true },
  primaryAccountHolderName: { type: String, required: true },
  accountNumber: { type: String, required: true },
  typeOfAccount: { type: String, required: false, enum: Object.values(TYPE_OF_BANK_ACCOUNT), default: TYPE_OF_BANK_ACCOUNT.SAVINGS },
  ifscCode: { type: String, required: true },
  bankName: { type: String, required: false },
  branchName: { type: String, required: false },
  branchAddress: { type: String, required: false },
  branchContactNumber: { type: String, required: false },
  branchCity: { type: String, required: false },
  branchState: { type: String, required: false },
  branchDistrict: { type: String, required: false },
  cancelledCheque: { type: String, required: false },
  isVerified: { type: Boolean, required: false, default: false },
  isPrimary: { type: Boolean, required: false, default: false }
}, { timestamps: true });
var bankAccountMasterModal = mongoose19.model(constants_default.RELATIONAL_DB_NAMES.BANK_ACCOUNTS, BankAccountMasterSchema);
var bankaccountmaster_default = bankAccountMasterModal;
var CreateBankAccountValidateSchema = import_zod8.default.object({
  body: import_zod8.default.object({
    investorprofileId: import_zod8.default.string().min(2, "Please provide a valid investor profile ID."),
    bankaccountObj: import_zod8.default.object({
      primaryAccountHolderName: import_zod8.default.string().min(2, "Please provide a valid account holder name."),
      accountNumber: import_zod8.default.string().min(2, "Please provide a valid account number."),
      ifscCode: import_zod8.default.string().min(2, "Please provide a valid IFSC code."),
      bankName: import_zod8.default.string().min(2, "Please provide a valid bank name."),
      branchName: import_zod8.default.string().min(2, "Please provide a valid branch name.")
    })
  }),
  query: import_zod8.default.object({}).optional(),
  params: import_zod8.default.object({}).optional()
});
async function createBankAccountMaster(bankAccountObj) {
  let bankAccount = await bankAccountMasterModal.create(bankAccountObj);
  return bankAccount;
}
async function getBankAccounts() {
  let bankAccounts = await bankAccountMasterModal.find({});
  return bankAccounts;
}
async function getBankAccountById(id) {
  let IdObj = db_default.getObjectId(id);
  let bankAccount = await bankAccountMasterModal.findOne({ _id: IdObj });
  return bankAccount;
}
async function getOneBankAccountByInvestorProfile(investorProfileId) {
  let IdObj = db_default.getObjectId(investorProfileId);
  let bankAccount = await bankAccountMasterModal.findOne({ investorProfileId: IdObj });
  return bankAccount;
}
async function getBankAccountByMasterId(bankAccountMasterId) {
  let bankAccount = await bankAccountMasterModal.findOne({ bankAccountMasterId });
  return bankAccount;
}

// src/utils/investment/mf-investment-accounts.ts
async function createMfInvestmentAccount(payload) {
  const res = await FintechPrimitivesServiceClient.post(
    fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_INVESTMENT_ACCOUNT,
    { ...payload }
  );
  if (res && res.data) return res.data;
  throw new Error("Unexpected response from fintech primitives when creating MF investment account");
}
async function updateMfInvestmentAccount(id, payload) {
  if (!id) throw new Error("Missing MF investment account id");
  try {
    const res = await FintechPrimitivesServiceClient.patch(
      fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_INVESTMENT_ACCOUNT,
      { id, ...payload }
    );
    if (res && res.data) return res.data;
  } catch (err) {
    console.error("Error in updateMfInvestmentAccount:", err?.response?.data?.errors);
    throw new Error("Unexpected response from fintech primitives when updating MF investment account");
  }
}

// src/logic/investor-logic.ts
async function SyncFolioDefaults(investorProfileIdDb) {
  try {
    const investorProfileId = db_default.getObjectId(investorProfileIdDb);
    let investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileIdDb);
    if (!investmentAccount) {
      logger.warn(`No investment account found for investor ${investorProfileIdDb} during SyncFolioDefaults`);
      return;
    }
    let [email, phone, address, bank] = await Promise.all([
      emailmaster_default.findOne({ investorProfileId, isPrimary: true }),
      phonenumbermaster_default.findOne({ investorProfileId, isPrimary: true }),
      addressmaster_default.findOne({ investorProfileId }).sort({ createdAt: -1 }),
      bankaccountmaster_default.findOne({ investorProfileId, isPrimary: true })
    ]);
    if (!email) email = await emailmaster_default.findOne({ investorProfileId }).sort({ createdAt: -1 });
    if (!phone) phone = await phonenumbermaster_default.findOne({ investorProfileId }).sort({ createdAt: -1 });
    if (!bank) bank = await bankaccountmaster_default.findOne({ investorProfileId }).sort({ createdAt: -1 });
    const updates = {};
    if (email?.emailMasterId) updates.communicationEmail = email.emailMasterId;
    if (phone?.phoneNumberMasterId) updates.communicationPhone = phone.phoneNumberMasterId;
    if (address?.addressMasterId) updates.communicationAddress = address.addressMasterId;
    if (bank?.bankAccountMasterId) updates.payoutBankAccount = bank.bankAccountMasterId;
    if (Object.keys(updates).length === 0) return;
    await updateInvestmentAccountMaster(String(investmentAccount._id), { folioDefaults: { ...investmentAccount.folioDefaults, ...updates } });
    await updateMfInvestmentAccount(investmentAccount.investaccountMasterId || "", {
      folio_defaults: {
        communication_email_address: updates.communicationEmail || investmentAccount.folioDefaults?.communicationEmail || "",
        communication_mobile_number: updates.communicationPhone || investmentAccount.folioDefaults?.communicationPhone || "",
        communication_address: updates.communicationAddress || investmentAccount.folioDefaults?.communicationAddress || "",
        payout_bank_account: updates.payoutBankAccount || investmentAccount.folioDefaults?.payoutBankAccount || ""
      }
    });
    logger.info(`Folio defaults synchronized for investor ${investorProfileIdDb}`);
  } catch (error) {
    logger.error(`Error in SyncFolioDefaults for investor ${investorProfileIdDb}:`, error);
  }
}
async function CalculateProfileCompletion(investorProfileIdDb) {
  try {
    const profile = await getProfileById(investorProfileIdDb);
    if (!profile) return { percentage: 0, missingFields: ["Profile not found"] };
    const investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileIdDb);
    const folioDefaults = investmentAccount?.folioDefaults || {};
    const criteria = [
      { label: "PAN Verified", status: profile.isPANVerified },
      { label: "KYC Verified", status: profile.isKycVerified },
      { label: "Bank Account Verified", status: profile.isBankAccountVerified },
      { label: "Email Address", status: !!folioDefaults.communicationEmail },
      { label: "Phone Number", status: !!folioDefaults.communicationPhone },
      { label: "Communication Address", status: !!folioDefaults.communicationAddress },
      { label: "Payout Bank Account", status: !!folioDefaults.payoutBankAccount }
    ];
    const completedCount = criteria.filter((c) => c.status).length;
    const totalCount = criteria.length;
    const percentage = Math.round(completedCount / totalCount * 100);
    const missingFields = criteria.filter((c) => !c.status).map((c) => c.label);
    return {
      percentage,
      completedCount,
      totalCount,
      missingFields
    };
  } catch (error) {
    logger.error(`Error in CalculateProfileCompletion for investor ${investorProfileIdDb}:`, error);
    return { percentage: 0, missingFields: ["Error calculating completion"] };
  }
}

// src/logic/users.ts
async function InitializeAddressMaster(investorProfileId, investorProfileIdDb, addressObj) {
  try {
    let resAddress = await createAddress({
      profile: investorProfileId,
      line1: addressObj.addressLine1,
      line2: addressObj.addressLine2,
      country: addressObj.countryCode,
      postal_code: addressObj.postalCode,
      nature: addressObj.natureOfAddress
    });
    if (resAddress && resAddress.id) {
      let address = await createAddressesMaster({
        addressMasterId: resAddress.id,
        investorProfileId: investorProfileIdDb,
        addressLine1: addressObj.addressLine1,
        addressLine2: addressObj.addressLine2,
        city: addressObj.city,
        state: addressObj.state,
        country: addressObj.country,
        countryCode: addressObj.countryCode,
        postalCode: addressObj.postalCode,
        natureOfAddress: addressObj.natureOfAddress,
        isVerified: false
      });
      await SyncFolioDefaults(investorProfileIdDb);
      return address;
    }
  } catch (error) {
    logger.error("Error initializing address master:", error.response?.data || error.message);
  }
  return null;
}
async function InitializeEmailMaster(investorProfileId, investorProfileIdDb, email) {
  let resEmailAddress = await createEmailAddress({
    profile: investorProfileId,
    email
  });
  if (resEmailAddress && resEmailAddress.id) {
    let emailObj = await createEmailMaster({
      emailMasterId: resEmailAddress.id,
      investorProfileId: investorProfileIdDb,
      email,
      isVerified: false
    });
    await SyncFolioDefaults(investorProfileIdDb);
    return emailObj;
  }
}
async function InitializePhoneNumberMaster(investorProfileId, investorProfileIdDb, mobileNumber) {
  let resPhoneNumber = await createPhoneNumber({
    profile: investorProfileId,
    isd: DEFAULT_ISD,
    number: mobileNumber
  });
  if (resPhoneNumber && resPhoneNumber.id) {
    let phoneNumberObj = await createPhoneNumberMaster({
      phoneNumberMasterId: resPhoneNumber.id,
      investorProfileId: investorProfileIdDb,
      phoneNumber: mobileNumber,
      isd: DEFAULT_ISD,
      isVerified: false
    });
    await SyncFolioDefaults(investorProfileIdDb);
    return phoneNumberObj;
  }
}
async function InitializeInvestorProfile(userObj, isMember) {
  try {
    let resInvestorProfile = await createInvestorProfile({
      type: INVESTOR_TYPE,
      name: `${userObj.firstName} ${userObj.lastName}`,
      date_of_birth: formatISODate(new Date(userObj.birthday)),
      gender: userObj.gender,
      occupation: userObj.occupation,
      pan: userObj.pan,
      source_of_wealth: userObj.wealthSource,
      income_slab: userObj.annualIncome,
      pep_details: userObj.politicallyExposed,
      ip_address: "",
      tax_status: TAX_STATUS.RESIDENT_INDIVIDUAL,
      country_of_birth: fintech_primitives_default.INDIA_ANSI_CODE,
      first_tax_residency: {
        country: fintech_primitives_default.INDIA_ANSI_CODE,
        taxid_type: "pan",
        taxid_number: userObj.pan
      }
    });
    if (resInvestorProfile && resInvestorProfile.id) {
      let investorprofile = await createProfile2({
        investorProfileId: resInvestorProfile.id,
        name: `${userObj.firstName} ${userObj.lastName}`,
        dateOfBirth: new Date(userObj.birthday),
        userType: isMember ? constants_default.RELATIONAL_DB_NAMES.MEMBERS : constants_default.RELATIONAL_DB_NAMES.USERS,
        userInfo: userObj._id,
        occupation: userObj.occupation,
        pan: userObj.pan,
        riskTolerance: userObj.riskTolerance,
        investingExperience: userObj.investingExperience,
        employmentStatus: userObj.employmentStatus,
        sourceOfWealth: userObj.wealthSource,
        incomeSlab: userObj.annualIncome,
        politicallyExposed: userObj.politicallyExposed,
        investingTimeLine: userObj.investingTimeline
      });
      await InitializeEmailMaster(resInvestorProfile.id, String(investorprofile._id), userObj.email);
      await InitializePhoneNumberMaster(resInvestorProfile.id, String(investorprofile._id), userObj.mobileNumber);
    }
  } catch (error) {
    logger.error("Error initializing investor profile:", error);
  }
}
var InitializeInvestorProfileMinorMember = async (memberObj, nomineeObj) => {
  try {
    let resInvestorProfile = await createInvestorProfile({
      type: INVESTOR_TYPE,
      name: `${memberObj.firstName} ${memberObj.lastName}`,
      date_of_birth: formatISODate(new Date(memberObj.birthday)),
      gender: memberObj.gender,
      pan: memberObj.pan,
      ip_address: "",
      tax_status: TAX_STATUS.RESIDENT_MINOR,
      guardian_name: memberObj.guardianName,
      guardian_date_of_birth: memberObj.guardianBirthday ? formatISODate(new Date(memberObj.guardianBirthday)) : void 0,
      guardian_pan: memberObj.guardianPan
    });
    if (resInvestorProfile && resInvestorProfile.id) {
      let investorprofile = await createProfile2({
        investorProfileId: resInvestorProfile.id,
        name: `${memberObj.firstName} ${memberObj.lastName}`,
        taxStatus: TAX_STATUS.RESIDENT_MINOR,
        dateOfBirth: new Date(memberObj.birthday),
        userType: constants_default.RELATIONAL_DB_NAMES.MEMBERS,
        userInfo: memberObj._id,
        pan: memberObj.pan,
        gender: memberObj.gender,
        guardianName: memberObj.guardianName,
        guardianDateOfBirth: memberObj.guardianBirthday,
        guardianPan: memberObj.guardianPan
      });
    }
  } catch (error) {
    logger.error("Error initializing investor profile for member:", error);
  }
};

// src/controller/users.ts
var CreateUser = async (req, res, next) => {
  const b = req.body;
  let existingUser = await getUserByEmail(b.email);
  if (existingUser) {
    next(new AppError("User Already Exists!", import_http_status5.default.BAD_REQUEST));
    return;
  }
  let user = await createUser({ userName: `${b.firstName} ${b.lastName}`, email: b.email });
  let profile = await createProfile(profile_default.ADMIN_PROFILE);
  await InitializeInvestorProfile({ ...b, _id: user._id });
  await createAuthorisation({ userId: b.email, password: b.password, userInfo: user._id, userType: constants_default.RELATIONAL_DB_NAMES.USERS, profileId: profile._id });
  res.status(import_http_status5.default.OK).send({ message: constants_default.SUCCESS });
};
var GetAllUsers = async (req, res, next) => {
  let users = await getAllUsers();
  res.status(import_http_status5.default.OK).send({ message: constants_default.SUCCESS, users });
};
var GetUserInfoById = async (req, res, next) => {
  const _id = req.params.id;
  if (!_id) {
    next(new AppError("Please provide valid user id", import_http_status5.default.BAD_REQUEST));
    return;
  }
  let user = await getUserInfoById(_id);
  res.status(import_http_status5.default.OK).send({ message: constants_default.SUCCESS, user });
};
var GetUserInfoByToken = async (req, res, next) => {
  let { id: _id } = req.user;
  if (!_id) {
    next(new AppError("Please provide valid user id", import_http_status5.default.BAD_REQUEST));
    return;
  }
  let user = await getUserInfoByAuthId(_id);
  console.log(user);
  res.status(import_http_status5.default.OK).send({ message: constants_default.SUCCESS, user });
};

// src/controller/members.ts
var import_http_status6 = __toESM(require("http-status"));

// src/utils/r2.ts
var import_client_s3 = require("@aws-sdk/client-s3");
var import_s3_request_presigner = require("@aws-sdk/s3-request-presigner");
var s3Client = new import_client_s3.S3Client({
  region: "auto",
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || ""
  }
});
var BUCKET_NAME = process.env.CLOUDFLARE_R2_BUCKET_NAME;
var getPresignedUploadUrl = async (key, contentType) => {
  if (!BUCKET_NAME) throw new Error("Cloudflare R2 Bucket Name not configured");
  const command = new import_client_s3.PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    ContentType: contentType
  });
  return await (0, import_s3_request_presigner.getSignedUrl)(s3Client, command, { expiresIn: 3600 });
};

// src/controller/members.ts
var import_nanoid3 = require("nanoid");
var CreateMember = async (req, res, next) => {
  const b = req.body;
  let { userInfoId: parentId } = req.user;
  let member = await createMember({ userName: `${b.firstName} ${b.lastName}`, parentId });
  if (!isMinor(b.birthday)) {
    await InitializeInvestorProfile({ ...b, _id: member._id }, true);
    return res.status(import_http_status6.default.OK).send({ message: constants_default.SUCCESS });
  }
  let gaurdian = await getProfileByUserId(parentId);
  await InitializeInvestorProfileMinorMember({
    ...b,
    _id: member._id,
    guardianName: gaurdian ? gaurdian.name : void 0,
    guardianBirthday: gaurdian ? gaurdian.dateOfBirth : void 0,
    guardianPan: gaurdian ? gaurdian.pan : void 0
  }, b.nominee);
  res.status(import_http_status6.default.OK).send({ message: constants_default.SUCCESS });
};
var GetMembersByParentId = async (req, res, next) => {
  const parentId = req.params.parentId;
  if (!parentId) {
    next(new AppError("Please provide valid parent id", import_http_status6.default.BAD_REQUEST));
    return;
  }
  let members = await getAllMembersByParentId(parentId);
  res.status(import_http_status6.default.OK).send({ message: constants_default.SUCCESS, members });
};
var GetMembersByParentIdToken = async (req, res, next) => {
  let { id: parentId } = req.user;
  if (!parentId) {
    next(new AppError("Please provide valid parent id", import_http_status6.default.BAD_REQUEST));
    return;
  }
  let members = await getAllMembersByParentId(parentId);
  res.status(import_http_status6.default.OK).send({ message: constants_default.SUCCESS, members });
};
var GetMemberById = async (req, res, next) => {
  const _id = req.params.memberId;
  if (!_id) {
    next(new AppError("Please provide valid member id", import_http_status6.default.BAD_REQUEST));
    return;
  }
  const member = await getMemberInfoById(_id);
  if (!member) {
    next(new AppError("Member not found", import_http_status6.default.NOT_FOUND));
    return;
  }
  res.status(import_http_status6.default.OK).send({ message: constants_default.SUCCESS, member });
};
var UpdateMember = async (req, res, next) => {
  try {
    const memberId = req.params.memberId;
    const { firstName, lastName, profileImage, mediaId } = req.body;
    if (!memberId) {
      next(new AppError("Member ID is required", import_http_status6.default.BAD_REQUEST));
      return;
    }
    const memberUpdate = {};
    if (firstName && lastName) memberUpdate.userName = `${firstName} ${lastName}`;
    if (mediaId) memberUpdate.profileImage = mediaId;
    let investor = await getProfileById(memberId);
    if (investor?.userType === constants_default.RELATIONAL_DB_NAMES.MEMBERS) {
      await updateMemberById(String(investor.userInfo), { $set: memberUpdate });
    } else if (investor?.userType === constants_default.RELATIONAL_DB_NAMES.USERS) {
      await updateUserById(String(investor.userInfo), { $set: memberUpdate });
    }
    if (investor) {
      if (firstName && lastName) {
        await updateProfileById(String(investor?._id), { $set: { name: `${firstName} ${lastName}` } });
      }
    }
    res.status(import_http_status6.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};
var RequestPhotoUpload = async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const { memberId: investorId, fileType, fileName } = req.body;
    if (!investorId || !fileType) {
      next(new AppError("memberId and fileType are required", import_http_status6.default.BAD_REQUEST));
      return;
    }
    const extension = fileName ? fileName.split(".").pop() : "jpg";
    const storageKey = `profiles/${investorId}/${(0, import_nanoid3.nanoid)()}.${extension}`;
    const presignedUrl = await getPresignedUploadUrl(storageKey, fileType);
    const media = await createMedia({
      storageKey,
      mediaType: fileType.split("/")[0].toUpperCase(),
      mimeType: fileType,
      userId,
      status: MEDIA_STATUS.PENDING
    });
    res.status(import_http_status6.default.OK).send({
      message: constants_default.SUCCESS,
      data: { presignedUrl, mediaId: media._id, storageKey }
    });
  } catch (error) {
    next(error);
  }
};
var ConfirmPhotoUpload = async (req, res, next) => {
  try {
    const { memberId: investorId, mediaId, storageKey } = req.body;
    if (!investorId || !mediaId || !storageKey) {
      next(new AppError("memberId, mediaId and storageKey are required", import_http_status6.default.BAD_REQUEST));
      return;
    }
    await updateMediaStatus(mediaId, MEDIA_STATUS.READY);
    let investor = await getProfileById(investorId);
    console.log(investorId, mediaId, investor);
    if (investor?.userType === constants_default.RELATIONAL_DB_NAMES.MEMBERS) {
      await updateMemberById(String(investor.userInfo), { $set: { profileImage: mediaId } });
    } else if (investor?.userType === constants_default.RELATIONAL_DB_NAMES.USERS) {
      await updateUserById(String(investor.userInfo), { $set: { profileImage: mediaId } });
    }
    res.status(import_http_status6.default.OK).send({ message: constants_default.SUCCESS, data: { storageKey, mediaId } });
  } catch (error) {
    next(error);
  }
};

// src/router/users.ts
var users_default2 = (router) => {
  router.get("/get/all/users", CatchAsync(GetAllUsers));
  router.get("/get/user/info/:id", CatchAsync(GetUserInfoById));
  router.get("/get/user/infobytoken", CatchAsync(GetUserInfoByToken));
  router.post("/create/member", zod_validate_default(CreateMemberValidateSchema), CatchAsync(CreateMember));
  router.patch("/update/member/:memberId", CatchAsync(UpdateMember));
  router.get("/get/member/info/:memberId", CatchAsync(GetMemberById));
  router.get("/get/members/byparentId/:parentId", CatchAsync(GetMembersByParentId));
  router.get("/get/members/byparent", CatchAsync(GetMembersByParentIdToken));
  router.post("/members/request-photo-upload", CatchAsync(RequestPhotoUpload));
  router.post("/members/confirm-photo-upload", CatchAsync(ConfirmPhotoUpload));
};

// src/controller/authentication.ts
var import_http_status7 = __toESM(require("http-status"));

// src/utils/token-generation.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"));
var GenerateAcessToken = (payload) => {
  const issuer = process.env.TOKEN_ISSUER || "app";
  const algorithm = process.env.TOKEN_ALGORITHM || "HS256";
  const access_secret = process.env.ACCESS_SECRET;
  if (!access_secret) {
    throw new Error("ACCESS_SECRET environment variable is not configured.");
  }
  const expiresIn = process.env.ACCESS_EXPIRES_IN || "15m";
  const tokenPayload = {
    user: payload.userId
  };
  const options = {
    algorithm,
    expiresIn,
    issuer,
    subject: payload.userId
  };
  return import_jsonwebtoken.default.sign(tokenPayload, access_secret, options);
};
var GenerateRefreshToken = (payload) => {
  const issuer = process.env.TOKEN_ISSUER || "app";
  const algorithm = process.env.TOKEN_ALGORITHM || "HS256";
  const referesh_secret = process.env.REFRESH_SECRET;
  if (!referesh_secret) {
    throw new Error("REFRESH_SECRET environment variable is not configured.");
  }
  const expiresIn = process.env.REFRESH_EXPIRES_IN || "15m";
  const tokenPayload = {
    user: payload.userId
  };
  const options = {
    algorithm,
    expiresIn,
    issuer,
    subject: payload.userId
  };
  return import_jsonwebtoken.default.sign(tokenPayload, referesh_secret, options);
};
var VerifyToken = (refreshToken) => {
  const referesh_secret = process.env.REFRESH_SECRET;
  if (!referesh_secret) {
    throw new Error("REFRESH_SECRET environment variable is not configured.");
  }
  const decoded = import_jsonwebtoken.default.verify(refreshToken, referesh_secret);
  if (!decoded.user) {
    throw new import_jsonwebtoken.default.JsonWebTokenError("Missing required claims: userId");
  }
  return decoded.user;
};

// src/controller/authentication.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"));
var Login = async (req, res, next) => {
  const b = req.body;
  let message = "User Doesn't Exists!";
  const existingUser = await getByUserID(b.userId);
  if (existingUser) {
    const isPasswordMatch = await comparePassword(b.password, existingUser.password);
    if (isPasswordMatch) {
      let access_token = GenerateAcessToken({ userId: String(existingUser._id) });
      let refresh_token = GenerateRefreshToken({ userId: String(existingUser._id) });
      existingUser.refereshToken = refresh_token;
      existingUser.save();
      return res.status(import_http_status7.default.OK).send({ status: constants_default.SUCCESS, token: access_token, refresh_token });
    }
    message = "Password Doesn't Match";
  }
  next(new AppError(message, import_http_status7.default.BAD_REQUEST));
};
var REFRESH_ACCESS_TOKEN = async (req, res, next) => {
  try {
    const refreshToken = req.body.refersh_token;
    if (!refreshToken) {
      next(new AppError("Refresh token missing", import_http_status7.default.BAD_REQUEST));
      return;
    }
    let id = VerifyToken(refreshToken);
    let access_token = GenerateAcessToken({ userId: id });
    return res.status(import_http_status7.default.OK).send({ status: constants_default.SUCCESS, token: access_token });
  } catch (error) {
    if (error instanceof import_jsonwebtoken2.default.TokenExpiredError) {
      next(new AppError(error.message, import_http_status7.default.UNAUTHORIZED));
      throw new Error(error.message);
    }
    if (error instanceof import_jsonwebtoken2.default.JsonWebTokenError) {
      next(new AppError(error.message, import_http_status7.default.UNAUTHORIZED));
      throw new Error(error.message);
    }
    throw error;
  }
};

// src/router/authorisation.ts
var WITHOUT_TOEKN = (router) => {
  router.post("/create/user", zod_validate_default(CreateUserValidateSchema), CatchAsync(CreateUser));
  router.post("/login", zod_validate_default(LoginValidateSchema), CatchAsync(Login));
  router.post("/refresh/token", REFRESH_ACCESS_TOKEN);
};
var authorisation_default = { WITHOUT_TOEKN };

// src/utils/passport.ts
var import_http_status8 = __toESM(require("http-status"));
var import_passport_jwt = require("passport-jwt");
var init2 = (passport2) => {
  const access_secret = process.env.ACCESS_SECRET;
  const issuer = process.env.TOKEN_ISSUER || "app";
  if (!access_secret) {
    throw new Error("ACCESS_SECRET environment variable is not configured.");
  }
  const opts = {
    jwtFromRequest: import_passport_jwt.ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: access_secret,
    issuer
  };
  passport2.use(new import_passport_jwt.Strategy(opts, async (jwt_payload, done) => {
    try {
      const user = await getUserInfoByAuthId(jwt_payload.user);
      if (user) {
        const ui = user.userInfo;
        const investorProfile = await getProfileByUserId(ui?._id);
        let userInfo = {
          id: jwt_payload.user,
          is_active: true,
          userInfoId: ui?._id,
          clientId: ui?.clientId,
          investorProfileId: investorProfile?._id
        };
        return done(null, userInfo);
      } else {
        return done(null, false, "User found in token but not in record");
      }
    } catch (err) {
      return done(err, false);
    }
  }));
  return passport2;
};
var JWTpassport = (passport2) => (req, res, next) => {
  passport2.authenticate("jwt", { session: false }, (err, userInfo, message) => {
    if (err) {
      return next(new AppError(message, import_http_status8.default.UNAUTHORIZED));
    }
    if (userInfo) {
      req.user = userInfo;
      return next();
    } else {
      return next(new AppError(JSON.parse(JSON.stringify(message)).message, import_http_status8.default.UNAUTHORIZED));
    }
  })(req, res, next);
};
var passport_default = { init: init2, JWTpassport };

// src/controller/master-data.ts
var import_http_status9 = __toESM(require("http-status"));

// src/utils/rta-gateway.ts
async function getCountries() {
  let res = await FintechPrimitivesServiceClient.get(fintech_primitives_default.ENDPOINTS.GET_COUNTRIES);
  let countries = [];
  if (res.data && Array.isArray(res.data.countries)) {
    for (let country of res.data.countries) {
      countries.push({ ansiCode: country.ansi_code, name: country.name });
    }
  }
  await redis_default.set(fintech_primitives_default.REDIS_CACHE_KEYS.COUNTRIES, JSON.stringify(countries));
  return countries;
}
async function getStates() {
  let res = await FintechPrimitivesServiceClient.get(fintech_primitives_default.ENDPOINTS.GET_STATES);
  let states = [];
  console.log("States Response:", res.data);
  if (res.data && Array.isArray(res.data.states)) {
    for (let state of res.data.states) {
      states.push({ ansiCode: state.state_code, name: state.name, countryCode: state.country_ansi_code });
    }
  }
  return states;
}
async function getIFSCInformation(ifsc) {
  try {
    let res = await FintechPrimitivesServiceClient.get(fintech_primitives_default.ENDPOINTS.GET_IFSC_INFORMATION(ifsc));
    let ifscData = {
      ifscCode: "",
      micrCode: "",
      branchName: "",
      branchAddress: "",
      bankName: "",
      contact: "",
      city: "",
      district: "",
      state: ""
    };
    console.log("IFSC Information Response:", res.data);
    if (res.data && res.data.ifsc_code) {
      ifscData.ifscCode = res.data.ifsc_code;
      ifscData.micrCode = res.data.micr_code;
      ifscData.branchName = res.data.branch_name;
      ifscData.branchAddress = res.data.branch_address;
      ifscData.bankName = res.data.bank_name;
      ifscData.contact = res.data.contact;
      ifscData.city = res.data.city;
      ifscData.district = res.data.district;
      ifscData.state = res.data.state;
    }
    return ifscData;
  } catch (error) {
    logger.error("Error Fetching IFSC information:", error.response?.data || error.message || error, error.response?.data?.error?.errors);
    throw new Error("Failed to fetch IFSC information");
  }
}

// src/controller/master-data.ts
var GetCountries = async (req, res, next) => {
  const countries = await getCountries();
  res.status(import_http_status9.default.OK).send({ message: constants_default.SUCCESS, countries });
};
var GetStates = async (req, res, next) => {
  const states = await getStates();
  res.status(import_http_status9.default.OK).send({ message: constants_default.SUCCESS, states });
};
var GetIFSCInformation = async (req, res, next) => {
  const ifsc = req.params.ifsc;
  const ifscInformation = await getIFSCInformation(ifsc);
  res.status(import_http_status9.default.OK).send({ message: constants_default.SUCCESS, ifscInformation });
};

// src/middleware/redis.ts
var cacheMiddleware = (duration) => {
  return async (req, res, next) => {
    const key = `${constants_default.REDIS_CACHE_KEY_HEADER.REQUEST_CACHE}${req.originalUrl}`;
    try {
      const cachedData = await redis_default.get(key);
      if (cachedData) {
        res.status(200).json(JSON.parse(cachedData));
        return;
      }
      const originalSend = res.json;
      res.json = (body) => {
        redis_default.setEx(key, duration, JSON.stringify(body));
        return originalSend.call(res, body);
      };
      next();
    } catch (error) {
      logger.error("Cache Middleware Error:", error);
      next();
    }
  };
};

// src/router/master-data.ts
var WITHOUT_TOKEN = (router) => {
  router.get("/fetch/countries", cacheMiddleware(constants_default.REDIS_TIME_DURATIONS.THIRTY_DAYS), CatchAsync(GetCountries));
  router.get("/fetch/states", cacheMiddleware(constants_default.REDIS_TIME_DURATIONS.THIRTY_DAYS), CatchAsync(GetStates));
  router.get("/fetch/bank-info/byisfc/:ifsc", CatchAsync(GetIFSCInformation));
};
var master_data_default = { WITHOUT_TOKEN };

// src/controller/preverification.ts
var import_http_status10 = __toESM(require("http-status"));

// src/enums/verification.ts
var VERIFICATION_STATUS = {
  CREATED: "created",
  INITIATED: "initiated",
  PENDING: "pending",
  IN_PROGRESS: "in_progress",
  VERIFIED: "verified",
  NOT_VERIFIED: "not_verified",
  COMPLETED: "completed",
  FAILED: "failed",
  REJECTED: "rejected",
  EXPIRED: "expired"
};

// src/utils/preverification.ts
async function createPreVerification(obj) {
  try {
    const payload = {};
    payload.investor_identifier = obj.investor_identifier || obj.pan || void 0;
    if (obj.pan || obj.investor_identifier) payload.pan = { value: obj.pan || obj.investor_identifier };
    if (obj.name) payload.name = { value: obj.name };
    if (obj.dob) payload.date_of_birth = { value: obj.dob };
    if (obj.accountNumber) {
      payload.bank_accounts = [{
        value: {
          account_number: obj.accountNumber,
          ifsc_code: obj.ifsc,
          account_type: TYPE_OF_BANK_ACCOUNT.SAVINGS
        },
        verify_manually_if_required: false
      }];
    }
    console.log("Pre-verification request payload:", payload);
    const response = await CybrillaPOAGateWayServiceClient.post(fintech_primitives_default.POA_ENDPOINTS.PRE_VERIFICATION, payload);
    return response.data;
  } catch (error) {
    console.log(error?.response?.data?.error || error.message || error);
    throw new Error(error?.response?.data?.message || "Pre-verification call failed");
  }
}
async function getPreVerification(preVerificationId) {
  try {
    const path2 = `${fintech_primitives_default.POA_ENDPOINTS.PRE_VERIFICATION}/${preVerificationId}`;
    const response = await CybrillaPOAGateWayServiceClient.get(path2);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || "Pre-verification call failed");
  }
}
function parsePreVerificationResponse(resp) {
  const cybrillaId = resp?.id;
  const overallStatus = resp?.status;
  const panNode = resp?.pan;
  const pan = {
    value: panNode?.value,
    status: panNode?.status,
    isVerified: panNode?.status === VERIFICATION_STATUS.VERIFIED,
    errorCode: panNode?.status === VERIFICATION_STATUS.FAILED ? panNode?.code : null,
    errorReason: panNode?.status === VERIFICATION_STATUS.FAILED ? panNode?.reason : null
  };
  const nameNode = resp?.name;
  const name = {
    value: nameNode?.value,
    status: nameNode?.status,
    isVerified: nameNode?.status === VERIFICATION_STATUS.VERIFIED,
    errorCode: nameNode?.status === VERIFICATION_STATUS.FAILED ? nameNode?.code : null,
    errorReason: nameNode?.status === VERIFICATION_STATUS.FAILED ? nameNode?.reason : null
  };
  const dobNode = resp?.date_of_birth;
  const dob = {
    value: dobNode?.value,
    status: dobNode?.status,
    isVerified: dobNode?.status === VERIFICATION_STATUS.VERIFIED,
    errorCode: dobNode?.status === VERIFICATION_STATUS.FAILED ? dobNode?.code : null,
    errorReason: dobNode?.status === VERIFICATION_STATUS.FAILED ? dobNode?.reason : null
  };
  let verifiedAccount = { accountNumber: "", ifsc: "", isVerified: false, status: "", errorReason: "", errorCode: "" };
  const bankAccount = resp?.bank_accounts && resp.bank_accounts[0] ? resp.bank_accounts[0] : null;
  console.log("Bank Account", bankAccount);
  if (bankAccount) {
    const isBankVerified = bankAccount?.status === VERIFICATION_STATUS.VERIFIED;
    verifiedAccount = {
      accountNumber: bankAccount?.value?.account_number,
      ifsc: bankAccount?.value?.ifsc_code,
      status: bankAccount?.status,
      isVerified: isBankVerified,
      errorReason: bankAccount?.status === VERIFICATION_STATUS.FAILED ? bankAccount?.reason : null,
      errorCode: bankAccount?.status === VERIFICATION_STATUS.FAILED ? bankAccount?.code : null
    };
  }
  const errorCode = resp?.readiness?.code || null;
  const errorReason = resp?.readiness?.reason || null;
  return {
    cybrillaId,
    overallStatus,
    errorCode,
    errorReason,
    verifiedAccount,
    name,
    pan,
    dob
  };
}
async function updateLocalVerificationFlags(investorProfileId, parsed) {
  const idObj = db_default.getObjectId(investorProfileId);
  if (parsed.pan.isVerified) {
    try {
      await investorprofilemaster_default.findOneAndUpdate({ _id: idObj }, { isPANVerified: true }, { new: true });
    } catch (e) {
    }
  }
  if (parsed.verifiedAccount && parsed.verifiedAccount.isVerified) {
    try {
      const bank = await bankaccountmaster_default.findOne({ investorProfileId: idObj, accountNumber: parsed.verifiedAccount.accountNumber });
      if (bank) {
        await bankaccountmaster_default.findOneAndUpdate({ _id: bank._id }, { isVerified: true }, { new: true });
      }
    } catch (e) {
    }
  }
  return true;
}

// src/models/verificationtransaction.ts
var mongoose20 = db_default.getInstance();
var VerificationTransactionSchema = new mongoose20.Schema({
  investorProfileId: { type: mongoose20.Schema.Types.ObjectId, required: true },
  pan: {
    value: { type: String, required: false },
    status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
    errorCode: { type: String, required: false },
    errorReason: { type: String, required: false }
  },
  bank: {
    accountNumber: { type: String, required: false },
    ifsc: { type: String, required: false },
    status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
    errorCode: { type: String, required: false },
    errorReason: { type: String, required: false }
  },
  name: {
    value: { type: String, required: false },
    status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
    errorCode: { type: String, required: false },
    errorReason: { type: String, required: false }
  },
  dob: {
    value: { type: Date, required: false },
    status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
    errorCode: { type: String, required: false },
    errorReason: { type: String, required: false }
  },
  cybrillaId: { type: String, required: false },
  status: { type: String, required: false, enum: Object.values(VERIFICATION_STATUS), default: VERIFICATION_STATUS.CREATED },
  errorCode: { type: String, required: false },
  errorReason: { type: String, required: false }
}, { timestamps: true });
var VerificationTransactionModel = mongoose20.model(constants_default.RELATIONAL_DB_NAMES.VERIFICATION_TRANSACTIONS, VerificationTransactionSchema);
async function createVerificationTransaction(obj) {
  return await VerificationTransactionModel.create(obj);
}
async function findVerificationByInvestorAndIdentifiers(investorProfileId, identifiers) {
  const query = { investorProfileId: db_default.getObjectId(investorProfileId) };
  if (identifiers.pan) query["pan.value"] = identifiers.pan;
  if (identifiers.accountNumber) query["bank.accountNumber"] = identifiers.accountNumber;
  console.log("Querying verification transaction with:", query);
  return await VerificationTransactionModel.findOne(query);
}
async function updateVerificationTransaction(id, updateObj) {
  let toUpdate = {};
  if (updateObj.pan) toUpdate.pan = updateObj.pan;
  if (updateObj.bank) toUpdate.bank = updateObj.bank;
  if (updateObj.cybrillaId) toUpdate.cybrillaId = updateObj.cybrillaId;
  if (updateObj.status) toUpdate.status = updateObj.status;
  if (updateObj.errorCode) toUpdate.errorCode = updateObj.errorCode;
  if (updateObj.errorReason) toUpdate.errorReason = updateObj.errorReason;
  if (updateObj.name) toUpdate.name = updateObj.name;
  if (updateObj.dob) toUpdate.dob = updateObj.dob;
  return await VerificationTransactionModel.findOneAndUpdate({ _id: id }, toUpdate, { new: true });
}

// src/controller/preverification.ts
var PreVerification = async (req, res, next) => {
  try {
    const { investorProfileId, pan, name, ifsc, dob, accountNumber, isPanVerification, isBankVerification } = req.body;
    if (!investorProfileId) {
      return next(new AppError("investorProfileId is required", import_http_status10.default.BAD_REQUEST));
    }
    let investorProfile = await getProfileById(investorProfileId);
    if (!investorProfile) {
      return next(new AppError("Investor profile not found", import_http_status10.default.BAD_REQUEST));
    }
    const identifiers = {};
    if (pan) identifiers.pan = pan;
    if (accountNumber) identifiers.accountNumber = accountNumber;
    let existing = await findVerificationByInvestorAndIdentifiers(investorProfileId, identifiers);
    if (existing && existing.cybrillaId && existing.status !== VERIFICATION_STATUS.FAILED) {
      const remote = await getPreVerification(existing.cybrillaId);
      const parsed = parsePreVerificationResponse(remote);
      const updated = await updateVerificationTransaction(String(existing._id), {
        cybrillaId: parsed.cybrillaId,
        status: parsed.overallStatus,
        errorCode: parsed.errorCode,
        errorReason: parsed.errorReason,
        name: parsed.name,
        pan: parsed.pan,
        dob: parsed.dob,
        bank: parsed.verifiedAccount
      });
      await updateLocalVerificationFlags(investorProfileId, parsed);
      let responseData = { status: constants_default.SUCCESS };
      if (isPanVerification) responseData.isPanVerified = parsed.pan.isVerified;
      if (isBankVerification) responseData.isBankVerified = parsed.verifiedAccount.isVerified;
      return res.status(import_http_status10.default.OK).send(responseData);
    }
    const newTx = await createVerificationTransaction({ investorProfileId, status: VERIFICATION_STATUS.CREATED });
    try {
      const remoteResp = await createPreVerification({ pan, name, dob, accountNumber, ifsc, investor_identifier: investorProfile?.pan });
      console.log("Cybrilla pre-verification response:", remoteResp);
      const parsed = parsePreVerificationResponse(remoteResp);
      const updated = await updateVerificationTransaction(
        String(newTx._id),
        {
          cybrillaId: parsed.cybrillaId,
          status: parsed.overallStatus,
          errorCode: parsed.errorCode,
          errorReason: parsed.errorReason,
          name: parsed.name,
          pan: parsed.pan,
          dob: parsed.dob,
          bank: parsed.verifiedAccount
        }
      );
      await updateLocalVerificationFlags(investorProfileId, parsed);
      let responseData = { status: constants_default.SUCCESS };
      if (isPanVerification) responseData.isPanVerified = parsed.pan.isVerified;
      if (isBankVerification) responseData.isBankVerified = parsed.verifiedAccount.isVerified;
      return res.status(import_http_status10.default.OK).send(responseData);
    } catch (err) {
      console.log("create", err?.response?.data?.error || err.message || err);
      await updateVerificationTransaction(String(newTx._id), { status: VERIFICATION_STATUS.FAILED, errorReason: err?.message || "Cybrilla call failed" });
      return next(new AppError(err?.response?.data?.message || "Pre-verification failed", import_http_status10.default.BAD_REQUEST));
    }
  } catch (error) {
    console.log("overall", error);
    next(new AppError(error.response?.data?.message || "Pre-verification failed", import_http_status10.default.BAD_REQUEST));
  }
};

// src/router/preverification.ts
var WITH_TOKEN = (router) => {
  router.post("/preverification", CatchAsync(PreVerification));
};
var preverification_default = { WITH_TOKEN };

// src/controller/mutualfunds.ts
var import_http_status11 = __toESM(require("http-status"));

// src/utils/mutual-funds-analytics.ts
var import_axios13 = __toESM(require("axios"));
var import_cheerio = require("cheerio");
var XLSX = __toESM(require("xlsx"));
var AMFI_TO_CONFIG_MAP = {
  "Multi Cap Fund": FUND_SUB_CATEGORY.MULTI_CAP,
  "Large Cap Fund": FUND_SUB_CATEGORY.LARGE_CAP,
  "Mid Cap Fund": FUND_SUB_CATEGORY.MID_CAP,
  "Small Cap Fund": FUND_SUB_CATEGORY.SMALL_CAP,
  "Large & Mid Cap Fund": FUND_SUB_CATEGORY.LARGE_AND_MID_CAP,
  "Flexi Cap Fund": FUND_SUB_CATEGORY.FLEXI_CAP,
  "ELSS": FUND_SUB_CATEGORY.ELSS,
  "Sectoral/ Thematic": FUND_SUB_CATEGORY.SECTORAL_THEMATIC,
  "Index Funds": FUND_SUB_CATEGORY.INDEX_PASSIVE,
  "Multi Asset Allocation": FUND_SUB_CATEGORY.MULTI_ASSET,
  "Aggressive Hybrid Fund": FUND_SUB_CATEGORY.EQUITY_HYBRID
};
async function fetchAndCalculateAnalyticsDataMutualFund(schemeCode) {
  try {
    const res = await import_axios13.default.get(`https://api.mfapi.in/mf/${schemeCode}`);
    const history = res.data.data;
    const meta = res.data.meta;
    const currentNav = parseFloat(history[0].nav);
    const prevNav = parseFloat(history[1].nav);
    const getPastNav = (days) => {
      const index = Math.min(days, history.length - 1);
      return parseFloat(history[index].nav);
    };
    const getChartPoints = (days, step) => {
      const points = [];
      for (let i = Math.min(days, history.length - 1); i >= 0; i -= step) {
        points.push({
          label: history[i].date,
          value: parseFloat(history[i].nav)
        });
      }
      return points;
    };
    const calcReturn = (pastNav, isLongTerm = false) => {
      if (isLongTerm) {
        return parseFloat(((Math.pow(currentNav / pastNav, 1 / 5) - 1) * 100).toFixed(2));
      }
      return parseFloat(((currentNav - pastNav) / pastNav * 100).toFixed(2));
    };
    let analyticsData = {
      name: meta.scheme_name,
      schemeCode,
      nav: parseFloat(currentNav.toFixed(2)),
      changeValue: parseFloat((currentNav - prevNav).toFixed(4)),
      changePercent: parseFloat(((currentNav - prevNav) / prevNav * 100).toFixed(2)),
      analytics: {
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_WEEK]: calcReturn(getPastNav(5)),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_MONTH]: calcReturn(getPastNav(22)),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.SIX_MONTH]: calcReturn(getPastNav(125)),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_YEAR]: calcReturn(getPastNav(250)),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.FIVE_YEAR]: calcReturn(getPastNav(1250), true)
      },
      charts: {
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_WEEK]: getChartPoints(5, 1),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_MONTH]: getChartPoints(22, 5),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.SIX_MONTH]: getChartPoints(125, 22),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_YEAR]: getChartPoints(250, 22),
        [MUTUAL_FUNDS_ANALYTICS_TIMELINE.FIVE_YEAR]: getChartPoints(1250, 63)
      },
      lastUpdated: /* @__PURE__ */ new Date()
    };
    redis_default.setEx(`${constants_default.REDIS_CACHE_KEY_HEADER.MUTUAL_FUNDS_ANALYTICS_DATA}${schemeCode}`, constants_default.REDIS_TIME_DURATIONS.ONE_DAY, JSON.stringify(analyticsData));
    return analyticsData;
  } catch (error) {
    logger.error("\u274C Mutual Analytics Failed:", error.message);
    throw error;
  }
}
async function fetchMultipleMutualFundsData(schemeCodes) {
  if (!schemeCodes || schemeCodes.length === 0) return [];
  const keys = schemeCodes.map(
    (schemeCode) => `${constants_default.REDIS_CACHE_KEY_HEADER.MUTUAL_FUNDS_ANALYTICS_DATA}${schemeCode}`
  );
  const cachedResults = await redis_default.mGet(keys);
  const finalData = [];
  const missingschemeCodes = [];
  cachedResults.forEach((cachedValue, index) => {
    if (cachedValue) {
      finalData.push(JSON.parse(cachedValue));
    } else {
      if (schemeCodes[index]) {
        missingschemeCodes.push(schemeCodes[index]);
      }
    }
  });
  if (missingschemeCodes.length > 0) {
    logger.info(`\u2601\uFE0F Cache Miss for ${missingschemeCodes.length} funds. Fetching fresh data...`);
    const freshDataPromises = missingschemeCodes.map(
      (schemeCode) => fetchAndCalculateAnalyticsDataMutualFund(schemeCode)
    );
    const freshResults = await Promise.all(freshDataPromises);
    freshResults.forEach((data) => {
      if (data) finalData.push(data);
    });
  }
  return finalData;
}

// src/models/investormasters/report.ts
var mongoose21 = db_default.getInstance();
var ObjectId6 = mongoose21.Types.ObjectId;
var InvestorGains = new mongoose21.Schema({
  investedAmount: { type: Number, required: false },
  currentValue: { type: Number, required: false },
  unrealizedGain: { type: Number, required: false },
  absoluteReturn: { type: Number, required: false },
  cagr: { type: Number, required: false },
  xirr: { type: Number, required: false }
});
var FundSchemeWiseAum = new mongoose21.Schema({
  [FUND_CATEGORY.EQUITY]: { type: Number, default: 0 },
  [FUND_CATEGORY.HYBRID]: { type: Number, default: 0 },
  [FUND_CATEGORY.DEBT]: { type: Number, default: 0 },
  [FUND_CATEGORY.LIQUID]: { type: Number, default: 0 },
  [FUND_CATEGORY.SOLUTION_ORIENTED]: { type: Number, default: 0 },
  [FUND_CATEGORY.OTHER]: { type: Number, default: 0 }
});
var SchemeWiseReturns = new mongoose21.Schema({
  isin: { type: String },
  schemeName: { type: String },
  planType: { type: String },
  investmentOption: { type: String },
  asOn: { type: Date },
  nav: { type: Number },
  investedAmount: { type: Number },
  currentValue: { type: Number },
  unrealizedGain: { type: Number },
  absoluteReturn: { type: Number },
  averageBuyingValue: { type: Number },
  units: { type: Number },
  xirr: { type: Number }
});
var ReportSchema = new mongoose21.Schema({
  mfInvestmentAccountId: { type: ObjectId6, ref: constants_default.RELATIONAL_DB_NAMES.INVESTMENT_ACCOUNT },
  reportType: { type: String, required: true, enum: Object.values(REPORT_TYPE) },
  investaccountGains: { type: InvestorGains, default: {} },
  schemeWiseReturns: { type: [SchemeWiseReturns], default: [] },
  fundSchemeWiseAum: { type: FundSchemeWiseAum, default: {} }
}, { timestamps: true });
var ReportModal = mongoose21.model("reports", ReportSchema);
var updateInvestmentAccountReportByMFInvestmentAccount = async (id, updateObj) => {
  let updated = await ReportModal.findOneAndUpdate({ mfInvestmentAccountId: id, reportType: REPORT_TYPE.MF_INVESTMENT_ACCOUNT_WISE_RETURNS }, { $set: updateObj }, { new: true, upsert: true });
  return updated;
};
var updateSchemeWiseReturnsByMFInvestmentAccount = async (id, updateObj) => {
  let updated = await ReportModal.findOneAndUpdate({ mfInvestmentAccountId: id, reportType: REPORT_TYPE.SCHEME_WISE_RETURNS }, { $set: updateObj }, { new: true, upsert: true });
  return updated;
};
var updateReportById = async (id, updateObj) => {
  let updated = await ReportModal.findOneAndUpdate({ _id: id }, { $set: updateObj }, { new: true, upsert: true });
  return updated;
};
var getInvestmentAccountReportsByMFInvestmentAccountIds = async (mfInvestmentAccountIds) => {
  let objIds = mfInvestmentAccountIds.map((id) => db_default.getObjectId(id));
  let reports = await ReportModal.find({ mfInvestmentAccountId: { $in: objIds }, reportType: REPORT_TYPE.MF_INVESTMENT_ACCOUNT_WISE_RETURNS });
  return reports;
};
var getSchemeWiseReportsByMFInvestmentAccountIds = async (mfInvestmentAccountIds) => {
  let objIds = mfInvestmentAccountIds.map((id) => db_default.getObjectId(id));
  let reports = await ReportModal.find({ mfInvestmentAccountId: { $in: objIds }, reportType: REPORT_TYPE.SCHEME_WISE_RETURNS });
  return reports;
};
var getFundSchemeWiseAum = async () => {
  let report = await ReportModal.findOne({ reportType: REPORT_TYPE.FUND_SCHEME_WISE_AUM });
  return report;
};
var createReport = async (report) => {
  let created = await ReportModal.create(report);
  return created;
};

// src/utils/investment/reports.ts
async function getInvestmentAccountWiseReturns(mfInvestmentAccountId) {
  if (!mfInvestmentAccountId) throw new Error("Missing MF investment account id");
  const payload = {
    mf_investment_account: mfInvestmentAccountId
  };
  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintech_primitives_default.ENDPOINTS.INVESTMENT_ACCOUNT_WISE_RETURNS,
      payload
    );
    if (res && res.data) {
      return res.data;
    }
  } catch (error) {
    throw new Error("Unexpected response from fintech primitives when fetching investment account wise returns: " + (error.response?.data?.message || error.message));
  }
}
async function getSchemeWiseReturns(mfInvestmentAccountId, tradedOnTo) {
  if (!mfInvestmentAccountId) throw new Error("Missing MF investment account id");
  const payload = {
    mf_investment_account: mfInvestmentAccountId
  };
  if (tradedOnTo) {
    payload.traded_on_to = tradedOnTo;
  }
  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintech_primitives_default.ENDPOINTS.SCHEME_WISE_RETURNS,
      payload
    );
    if (res && res.data) {
      return res.data;
    }
  } catch (error) {
    throw new Error("Unexpected response from fintech primitives when fetching scheme wise returns: " + (error.response?.data?.message || error.message));
  }
}
async function getFundSchemeCategoryWiseAumSummary(partner, tradedOnFrom, tradedOnTo) {
  const payload = {};
  if (partner) payload.partner = partner;
  if (tradedOnFrom) payload.traded_on_from = tradedOnFrom;
  if (tradedOnTo) payload.traded_on_to = tradedOnTo;
  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintech_primitives_default.ENDPOINTS.FUND_SCHEME_CATEGORY_WISE_AUM_SUMMARY,
      payload
    );
    if (res && res.data) return res.data;
  } catch (error) {
    throw new Error("Unexpected response from fintech primitives when fetching AUM summary: " + (error.response?.data?.message || error.message));
  }
}
async function SyncFundSchemeCategoryWiseAumSummary(partner, tradedOnFrom, tradedOnTo) {
  const cacheKey = `${constants_default.REDIS_CACHE_KEY_HEADER.AUM_BY_SCHEME}:${partner || "default"}:${tradedOnFrom || "none"}:${tradedOnTo || "none"}`;
  try {
    const cachedData = await redis_default.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }
    const reportData = await getFundSchemeCategoryWiseAumSummary(partner, tradedOnFrom, tradedOnTo);
    if (!reportData || !reportData.data || !reportData.data.columns || !reportData.data.rows) {
      throw new Error("Failed to fetch or parse AUM summary report data from fintech primitives");
    }
    const { rows } = reportData.data;
    let fundSchemeWiseAum = {};
    if (rows.length > 0) {
      rows.forEach((row) => {
        const category = row[0];
        const value = row[1];
        fundSchemeWiseAum[category] = value;
      });
    }
    let existingReport = await getFundSchemeWiseAum();
    if (existingReport) {
      await updateReportById(existingReport._id.toString(), { fundSchemeWiseAum });
    } else {
      await createReport(
        { fundSchemeWiseAum, reportType: REPORT_TYPE.FUND_SCHEME_WISE_AUM }
      );
    }
    await redis_default.set(cacheKey, JSON.stringify(fundSchemeWiseAum), { EX: constants_default.REDIS_TIME_DURATIONS.THIRTY_DAYS });
    return fundSchemeWiseAum;
  } catch (error) {
    throw error;
  }
}
async function SyncInvestmentAccountReturns(investorProfileId) {
  try {
    const cacheKey = `${constants_default.REDIS_CACHE_KEY_HEADER.INVESTMENT_ACCOUNT_WISE_RETURNS}:${investorProfileId}`;
    const cachedData = await redis_default.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }
    const investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);
    if (!investmentAccount || !investmentAccount.investaccountMasterId) {
      throw new Error("Mutual Fund Investment Account not found for this investor.");
    }
    const mfInvestmentAccountId = investmentAccount.investaccountMasterId;
    const reportData = await getInvestmentAccountWiseReturns(mfInvestmentAccountId);
    if (!reportData || !reportData.data || !reportData.data.columns || !reportData.data.rows) {
      throw new Error("Failed to fetch or parse report data from fintech primitives");
    }
    const { rows } = reportData.data;
    let investaccountGains = {};
    if (rows.length > 0) {
      const rowData = rows[0];
      investaccountGains.investedAmount = rowData[1];
      investaccountGains.currentValue = rowData[2];
      investaccountGains.unrealizedGain = rowData[3];
      investaccountGains.absoluteReturn = rowData[4];
      investaccountGains.cagr = rowData[5];
      investaccountGains.xirr = rowData[6];
    }
    await updateInvestmentAccountReportByMFInvestmentAccount(
      investmentAccount._id.toString(),
      { investaccountGains, mfInvestmentAccountId: investmentAccount._id.toString(), reportType: REPORT_TYPE.MF_INVESTMENT_ACCOUNT_WISE_RETURNS }
    );
    await redis_default.set(cacheKey, JSON.stringify(investaccountGains), { EX: constants_default.REDIS_TIME_DURATIONS.ONE_DAY });
    return investaccountGains;
  } catch (error) {
    throw error;
  }
}
async function SyncSchemeWiseReturns(investorProfileId, tradedOnTo) {
  try {
    const cacheKey = `${constants_default.REDIS_CACHE_KEY_HEADER.SCHEME_WISE_RETURNS}:${investorProfileId}`;
    const cachedData = await redis_default.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }
    const investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);
    if (!investmentAccount || !investmentAccount.investaccountMasterId) {
      throw new Error("Mutual Fund Investment Account not found for this investor.");
    }
    const mfInvestmentAccountId = investmentAccount.investaccountMasterId;
    const reportData = await getSchemeWiseReturns(mfInvestmentAccountId, tradedOnTo);
    if (!reportData || !reportData.data || !reportData.data.columns || !reportData.data.rows) {
      throw new Error("Failed to fetch or parse scheme wise report data from fintech primitives");
    }
    const { rows } = reportData.data;
    let schemeWiseReturns = [];
    if (rows.length > 0) {
      schemeWiseReturns = rows.map((row) => ({
        isin: row[0],
        schemeName: row[1],
        planType: row[2],
        investmentOption: row[3],
        asOn: new Date(row[4]),
        nav: row[5],
        investedAmount: row[6],
        currentValue: row[7],
        unrealizedGain: row[8],
        absoluteReturn: row[9],
        averageBuyingValue: row[10],
        units: row[11],
        xirr: row[12]
      }));
    }
    await updateSchemeWiseReturnsByMFInvestmentAccount(
      investmentAccount._id.toString(),
      { schemeWiseReturns, mfInvestmentAccountId: investmentAccount._id.toString(), reportType: REPORT_TYPE.SCHEME_WISE_RETURNS }
    );
    await redis_default.set(cacheKey, JSON.stringify(schemeWiseReturns), { EX: constants_default.REDIS_TIME_DURATIONS.ONE_DAY });
    return schemeWiseReturns;
  } catch (error) {
    throw error;
  }
}

// src/logic/mutualfunds.ts
function getLumpsumObject(thresholds) {
  if (!Array.isArray(thresholds)) return null;
  const th = thresholds.find((t) => t.type === TRANSACTION_TYPE2.LUMPSUM);
  if (!th) return null;
  return {
    amountMin: parseFloat(th.amountMin),
    amountMax: parseFloat(th.amountMax),
    amountMultiples: parseFloat(th.amountMultiples),
    dates: th.dates
  };
}
function getSipData(thresholds) {
  if (!Array.isArray(thresholds)) return null;
  const ths = thresholds.filter((t) => t.type === TRANSACTION_TYPE2.SIP);
  if (ths.length === 0) return null;
  return ths.map((th) => ({
    frequency: th.frequency,
    amountMin: parseFloat(th.amountMin),
    additionalAmountMin: parseFloat(th.additionalAmountMin),
    amountMax: parseFloat(th.amountMax),
    additionalAmountMax: parseFloat(th.additionalAmountMax),
    amountMultiples: parseFloat(th.amountMultiples),
    additionalAmountMultiples: parseFloat(th.additionalAmountMultiples),
    installmentsMin: parseFloat(th.installmentsMin),
    dates: th.dates
  }));
}
function getWithdrawalObject(thresholds) {
  if (!Array.isArray(thresholds)) return null;
  const th = thresholds.find((t) => t.type === TRANSACTION_TYPE2.WITHDRAWAL);
  if (!th) return null;
  return {
    amountMin: parseFloat(th.amountMin),
    amountMax: parseFloat(th.amountMax),
    amountMultiples: parseFloat(th.amountMultiples),
    dates: th.dates
  };
}
var TransformIndividualMutualFundData = async (data) => {
  if (!data) return [];
  let amfiIds = data.map((val) => val.amfiId);
  let analyticsData = await fetchMultipleMutualFundsData(amfiIds);
  let aumData = await SyncFundSchemeCategoryWiseAumSummary();
  return data.map((fund) => {
    let analytics = analyticsData.find((val) => val.schemeCode && val.schemeCode === fund.amfiId ? true : false);
    return {
      name: fund.schemeName,
      isin: fund.isin,
      amcLogo: fund.amcId?.image || "",
      lumpsum: getLumpsumObject(fund.thresholds),
      sip: getSipData(fund.thresholds),
      withdrawal: getWithdrawalObject(fund.thresholds),
      analytics,
      aum: aumData[fund.category]
    };
  });
};
var TransformRawBundledMutualFundsData = (data) => {
  if (!Array.isArray(data)) return [];
  return data.map((bundle) => {
    const subCategoryMap = {};
    (bundle.bundleConstituents || []).forEach((constituent) => {
      const fund = constituent.fundId;
      if (!fund) return;
      const subCategory = fund.subCategory || "Other";
      if (!subCategoryMap[subCategory]) {
        subCategoryMap[subCategory] = {
          subCategory: FUND_SUB_CATEGORIES_NAME[subCategory] || "Unknown",
          percentage: 0,
          items: []
        };
      }
      subCategoryMap[subCategory].items.push({
        isin: fund.isin,
        name: fund.schemeName,
        amcLogo: fund.amcId?.image || "",
        percentage: constituent.percentage || 0,
        lumpsum: getLumpsumObject(fund.thresholds),
        sip: getSipData(fund.thresholds),
        withdrawal: getWithdrawalObject(fund.thresholds)
      });
      subCategoryMap[subCategory].percentage += constituent.percentage || 0;
    });
    return {
      name: bundle.schemeName,
      id: bundle.bundleId,
      bundle: Object.values(subCategoryMap)
    };
  });
};
var InitiateMFLumpsumPurchase = async (data) => {
  const { investorId, isin, amount, ipAddress } = data;
  const investor = await getProfileById(investorId);
  const fund = await getFundByISIN(isin);
  const investmentAccount = await getInvestmentAccountByInvestorProfile(investorId);
  if (!investor) throw new Error("INVESTOR_NOT_FOUND");
  if (!fund) throw new Error("FUND_NOT_FOUND");
  if (!investmentAccount?.investaccountMasterId) throw new Error("INVESTMENT_ACCOUNT_REQUIRED");
  const payload = {
    mf_investment_account: investmentAccount.investaccountMasterId,
    scheme: fund.isin,
    amount,
    user_ip: ipAddress
  };
  const apiResponse = await createMFOrder(payload);
  return { apiResponse, fundId: fund?._id };
};
var FinalizeLocalOrderRecords = async (apiResponse, metadata) => {
  const { investorInternalId, fundInternalId, bundleId, uniqueBundleOrderId } = metadata;
  const amount = apiResponse.amount;
  try {
    const orderObj = {
      investorId: investorInternalId,
      orderType: ORDER_TYPE.LUMPSUM,
      totalAmount: amount,
      status: apiResponse.state || ORDER_STATUS.UNDER_REVIEW,
      // Use API state
      items: [{ fundId: fundInternalId, amount }]
    };
    if (bundleId) {
      orderObj.bundleId = bundleId;
      orderObj.uniqueBundleOrderId = uniqueBundleOrderId;
    }
    const newOrder = await createOrder(orderObj);
    const txObj = {
      orderId: newOrder._id,
      investorId: investorInternalId,
      fundId: fundInternalId,
      transactionType: TRANSACTION_TYPE.BUY,
      amount,
      status: apiResponse.state === ORDER_STATUS.FAILED ? TRANSACTION_STATUS.FAILED : TRANSACTION_STATUS.PENDING,
      mfPurchaseReferenceId: apiResponse.id,
      // ID from the response
      mfPurchaseOldReferenceId: apiResponse.old_id
    };
    const newTx = await createTransaction(txObj);
    return {
      orderId: newOrder._id,
      transactionId: newTx._id,
      externalId: apiResponse.id
    };
  } catch (err) {
    logger.error("Critical Error: API succeeded but local DB failed to sync.", err);
    throw new Error("LOCAL_SYNC_FAILED");
  }
};
var ProcessBatchLumpsumOrder = async (orders, { investorId, ip_address, bundleId, uniqueBundleOrderId }) => {
  const investor = await getProfileById(investorId);
  if (!investor) throw new Error("INVESTOR_NOT_FOUND");
  let funds = await getIndividualFunds();
  let fundMap = /* @__PURE__ */ new Map();
  funds.map((val) => fundMap.set(val.isin, val._id.toString()));
  let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor._id));
  let mfPurchaseOrders = [];
  orders.map((val) => {
    mfPurchaseOrders.push({
      mf_investment_account: investmentAccount?.investaccountMasterId || "",
      scheme: val.isin,
      amount: val.amount,
      user_ip: ip_address
    });
  });
  let mfPurchases = await createBatchMFOrder({
    mf_purchases: mfPurchaseOrders
  });
  if (mfPurchases.data && mfPurchases.data.length) {
    mfPurchases.data.map(async (order) => {
      let fundId = fundMap.get(order?.scheme);
      await FinalizeLocalOrderRecords(order, { bundleId, uniqueBundleOrderId, fundInternalId: fundId, investorInternalId: investor._id });
    });
  }
};

// src/controller/mutualfunds.ts
var GetIndividualMutualFunds = async (req, res, next) => {
  let funds = await getIndividualMutualFunds();
  let transformedFunds = await TransformIndividualMutualFundData(funds);
  res.status(import_http_status11.default.OK).send({ message: constants_default.SUCCESS, funds: transformedFunds });
};
var GetBundleMutualFunds = async (req, res, next) => {
  let funds = await getBundleMutualFunds();
  let transformedFunds = TransformRawBundledMutualFundsData(funds);
  res.status(import_http_status11.default.OK).send({ message: constants_default.SUCCESS, funds: transformedFunds });
};

// src/controller/mfPurchase.ts
var import_http_status12 = __toESM(require("http-status"));

// src/models/transactionmasters/paymentsmaster.ts
var import_mongoose_paginate_v29 = __toESM(require("mongoose-paginate-v2"));
var mongoose22 = db_default.getInstance();
var ObjectId7 = mongoose22.Types.ObjectId;
var paymentSchema = new mongoose22.Schema({
  paymentMasterId: { type: Number, required: false, unique: true },
  uniqueBundleOrderId: { type: String },
  orderId: { type: ObjectId7, ref: constants_default.RELATIONAL_DB_NAMES.ORDERS, required: false },
  investorId: { type: ObjectId7, ref: constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
  bankAccountId: { type: ObjectId7, ref: constants_default.RELATIONAL_DB_NAMES.BANK_ACCOUNTS },
  gatewayTransactionId: { type: String },
  // ID from Stripe/Razorpay/etc.
  paymentMethod: { type: String, enum: Object.values(PAYMENT_METHODS) },
  mandateId: { type: ObjectId7, ref: constants_default.RELATIONAL_DB_NAMES.MANDATES },
  tokenUrl: { type: String },
  // URL for completing payment (if applicable)
  amount: { type: mongoose22.Schema.Types.Decimal128 },
  status: { type: String, enum: Object.values(PAYMENT_STATUS) },
  errorCode: { type: String },
  errorReason: { type: String },
  paidAt: { type: Date }
}, { timestamps: true });
paymentSchema.plugin(import_mongoose_paginate_v29.default);
var PaymentModel = mongoose22.model(constants_default.RELATIONAL_DB_NAMES.PAYMENTS, paymentSchema);
var createPayment = async (txObj) => {
  return await PaymentModel.create(txObj);
};
var updatePayment = async (paymentId, updateObj) => {
  let IdObj = db_default.getObjectId(paymentId);
  return await PaymentModel.findOneAndUpdate({ _id: IdObj }, updateObj, { new: true });
};
var getPaymentByMasterId = async (paymentMasterId) => {
  return await PaymentModel.findOne({ paymentMasterId });
};
var getLastestPaymentByOrderId = async (orderId) => {
  let IdObj = db_default.getObjectId(orderId);
  return await PaymentModel.findOne({ orderId: IdObj }).sort({ createdAt: -1 });
};
var getLastestPaymentByUniqueBundleOrderId = async (uniqueBundleOrderId) => {
  return await PaymentModel.findOne({ uniqueBundleOrderId }).sort({ createdAt: -1 });
};

// src/utils/transactions/payment.ts
async function createPaymentMaster(payload) {
  try {
    const resp = await FintechPrimitivesServiceClient.post(fintech_primitives_default.ENDPOINTS.CREATE_PAYMENT, payload);
    logger.info("Fintech Primitives payment creation response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error creating payment:", error.response?.data || error.message || error);
    throw new Error("Failed to create payment");
  }
}

// src/controller/mfPurchase.ts
var CreateLumpsumPurchase = async (req, res, next) => {
  try {
    const { investorId, isin, amount } = req.body;
    const ip_address = req.headers.client_ip;
    if (!investorId || !isin || !amount) {
      next(new AppError("Missing required fields: investorId, isin, amount", import_http_status12.default.BAD_REQUEST));
      return;
    }
    let lumpsumOrder = await InitiateMFLumpsumPurchase({ investorId, isin, amount, ipAddress: ip_address || "" });
    let localOrder = {};
    if (lumpsumOrder) {
      localOrder = await FinalizeLocalOrderRecords(lumpsumOrder.apiResponse, { fundInternalId: lumpsumOrder.fundId, investorInternalId: investorId });
    }
    return res.status(import_http_status12.default.CREATED).send({ status: constants_default.SUCCESS, orderId: localOrder?.orderId, transactionId: localOrder?.transactionId });
  } catch (error) {
    logger.error("CreateLumpsumPurchase error", error);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};
var CreateBatchLumpsumOrder = async (req, res, next) => {
  const { investorId, bundleId, totalAmount } = req.body;
  const ip_address = req.headers.client_ip;
  try {
    let bundle = await getFundByBundleId(bundleId);
    let uniqueBundleOrderId = generateUniqueBundleOrderId();
    if (bundle?.bundleConstituents && bundle.bundleConstituents.length) {
      let orders = [];
      let investmentAmount = parseInt(totalAmount);
      bundle.bundleConstituents.map((val) => {
        orders.push({
          isin: val?.fundId?.isin,
          amount: investmentAmount * (val.percentage / 100)
        });
      });
      await ProcessBatchLumpsumOrder(orders, { ip_address, investorId, bundleId: bundle._id, uniqueBundleOrderId });
      return res.status(import_http_status12.default.CREATED).send({ status: constants_default.SUCCESS, uniqueBundleOrderId, bundleId: bundle._id });
    }
    next(new AppError("Bundle Not Found", import_http_status12.default.BAD_REQUEST));
  } catch (err) {
    logger.error("CreateBatchLumpsumPurchase error", err);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};
var GetOrderReviewStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!orderId) {
      next(new AppError("Missing orderId", import_http_status12.default.BAD_REQUEST));
      return;
    }
    if (String(orderId).startsWith(BUNDLE_ORDER_ID_PREFIX)) {
      const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
      if (!orders || orders.length === 0) {
        next(new AppError("Orders not found", import_http_status12.default.NOT_FOUND));
        return;
      }
      let isReviewCompleted2 = orders.every((order2) => order2.status === ORDER_STATUS.PENDING);
      let totalAmount = orders.reduce((sum, order2) => sum + parseFloat(String(order2.totalAmount)), 0);
      let isConsentUpdated2 = orders.every((order2) => order2.isConsentUpdated);
      let orderDetails2 = {
        amount: totalAmount
      };
      return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, orderId, isReviewCompleted: isReviewCompleted2, orderDetails: orderDetails2, isConsentUpdated: isConsentUpdated2 });
    }
    const order = await getOrderById(String(orderId));
    if (!order) {
      next(new AppError("Order not found", import_http_status12.default.NOT_FOUND));
      return;
    }
    let isReviewCompleted = order.status === ORDER_STATUS.PENDING;
    let isConsentUpdated = order.isConsentUpdated ? true : false;
    let orderDetails = {
      amount: parseFloat(String(order.totalAmount))
    };
    return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, orderId, isReviewCompleted, orderDetails, isConsentUpdated });
  } catch (error) {
    logger.error("GetOrderReviewStatus error", error);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};
var OrderConsentUpdation = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      next(new AppError("Missing orderId", import_http_status12.default.BAD_REQUEST));
      return;
    }
    if (String(orderId).startsWith(BUNDLE_ORDER_ID_PREFIX)) {
      const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
      if (!orders || orders.length === 0) {
        next(new AppError("Orders not found", import_http_status12.default.NOT_FOUND));
        return;
      }
      let isConsentUpdated = orders.every((order2) => order2.isConsentUpdated);
      if (isConsentUpdated) {
        return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, orderId });
      }
      const investorId = String(orders[0]?.investorId);
      let phoneNumberMaster2 = await getOnePhoneNumberMasterByInvestorProfileId(investorId);
      let emailMaster2 = await getOneEmailMasterByInvestorId(investorId);
      const ordersToUpdate = orders.filter((o) => !o.isConsentUpdated);
      if (ordersToUpdate.length > 0) {
        const orderIdsToUpdate = ordersToUpdate.map((o) => String(o._id));
        const transactions = await getTransactionsByOrderIds(orderIdsToUpdate);
        let batchConsentUpdation = [];
        for (const tx of transactions) {
          if (tx.mfPurchaseReferenceId) {
            await updateMFOrder({
              id: tx?.mfPurchaseReferenceId,
              consent: {
                email: emailMaster2?.email,
                isd_code: fintech_primitives_default.INDIAN_ISD_CODE,
                mobile: phoneNumberMaster2?.phoneNumber
              }
            });
          }
        }
        await updateOrdersByIds(orderIdsToUpdate, { isConsentUpdated: true });
        return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, orderId });
      }
      return next(new AppError("Failed to update consent", import_http_status12.default.INTERNAL_SERVER_ERROR));
    }
    const order = await getOrderById(String(orderId));
    if (!order) {
      next(new AppError("Order not found", import_http_status12.default.NOT_FOUND));
      return;
    }
    const transaction = await getTransactionByOrderId(String(orderId));
    if (order.isConsentUpdated) {
      return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, orderId });
    }
    let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(String(order.investorId));
    let emailMaster = await getOneEmailMasterByInvestorId(String(order.investorId));
    let respData = await updateMFOrder({
      id: transaction?.mfPurchaseReferenceId,
      consent: {
        email: emailMaster?.email,
        isd_code: fintech_primitives_default.INDIAN_ISD_CODE,
        mobile: phoneNumberMaster?.phoneNumber
      }
    });
    if (respData?.id) {
      await updateOrderById(String(orderId), { isConsentUpdated: true });
      return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, orderId });
    }
    next(new AppError("Failed to update consent", import_http_status12.default.INTERNAL_SERVER_ERROR));
  } catch (error) {
    logger.error("OrderConsentUpdation error", error);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};
var CreatePayment = async (req, res, next) => {
  try {
    const { orderId, transactionId, paymentMethod } = req.body;
    if (!orderId) {
      next(new AppError("Missing orderId", import_http_status12.default.BAD_REQUEST));
      return;
    }
    if (String(orderId).startsWith(BUNDLE_ORDER_ID_PREFIX)) {
      let orders = await getOrdersByUniqueBundleOrderId(String(orderId));
      if (!orders || orders.length === 0) {
        next(new AppError("Orders not found", import_http_status12.default.NOT_FOUND));
        return;
      }
      let paymentObj2 = await getLastestPaymentByUniqueBundleOrderId(String(orderId));
      if (paymentObj2) {
        if (paymentObj2.status === PAYMENT_STATUS.SUCCESS) {
          next(new AppError("Payment already completed for this order", import_http_status12.default.BAD_REQUEST));
          return;
        } else if (paymentObj2.status !== PAYMENT_STATUS.FAILED && paymentObj2.tokenUrl) {
          return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, tokenUrl: paymentObj2.tokenUrl });
        }
      }
      let totalAmount = orders.reduce((sum, order2) => sum + parseFloat(String(order2.totalAmount)), 0);
      const investorId = String(orders[0]?.investorId);
      let mfInvestmentAccount2 = await getInvestmentAccountByInvestorProfile(investorId);
      let bankAccount2 = await getBankAccountByMasterId(String(mfInvestmentAccount2?.folioDefaults?.payoutBankAccount || ""));
      let payment2 = await createPayment({
        uniqueBundleOrderId: orderId,
        investorId,
        bankAccountId: bankAccount2?._id,
        paymentMethod,
        amount: totalAmount,
        status: PAYMENT_STATUS.INITIATED,
        paidAt: /* @__PURE__ */ new Date()
      });
      let orderIds = orders.map((o) => String(o._id));
      let transactions = await getTransactionsByOrderIds(orderIds);
      for (let tx of transactions) {
        await updateTransactionById(String(tx._id), { paymentId: payment2._id });
      }
      let amc_order_ids = transactions.map((tx) => tx.mfPurchaseOldReferenceId).filter((id) => id != null);
      let respData2 = await createPaymentMaster({
        amc_order_ids,
        bank_account_id: bankAccount2?.oldBankAccountMasterId,
        payment_postback_url: fintech_primitives_default.POST_BACK_URLS.PURCHASE_SUCCESS,
        method: paymentMethod
      });
      if (respData2 && respData2?.token_url) {
        await updatePayment(String(payment2._id), { paymentMasterId: respData2.id, tokenUrl: respData2.token_url, status: PAYMENT_STATUS.PENDING });
        let batchConsentUpdation = transactions.map((tx) => ({
          id: tx.mfPurchaseReferenceId,
          state: ORDER_STATUS.CONFIRMED
        }));
        try {
          await updateBatchMFOrder({ mf_purchases: batchConsentUpdation });
        } catch (e) {
          logger.error(`Error updating batch mf_purchases for payment confirmed state`, e);
        }
        return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, tokenUrl: respData2.token_url });
      }
      next(new AppError("Payment initiation failed", import_http_status12.default.OK));
      return;
    }
    let order = await getOrderById(String(orderId));
    if (!order) {
      next(new AppError("Order not found", import_http_status12.default.NOT_FOUND));
      return;
    }
    let paymentObj = await getLastestPaymentByOrderId(String(orderId));
    if (paymentObj) {
      if (paymentObj.status === PAYMENT_STATUS.SUCCESS) {
        next(new AppError("Payment already completed for this order", import_http_status12.default.BAD_REQUEST));
        return;
      } else if (paymentObj.status !== PAYMENT_STATUS.FAILED && paymentObj.tokenUrl) {
        return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, tokenUrl: paymentObj.tokenUrl });
      }
    }
    let transaction = await getTransactionById(String(transactionId));
    let mfInvestmentAccount = await getInvestmentAccountByInvestorProfile(String(order.investorId));
    let bankAccount = await getBankAccountByMasterId(String(mfInvestmentAccount?.folioDefaults?.payoutBankAccount || ""));
    let payment = await createPayment({
      orderId,
      investorId: order.investorId,
      bankAccountId: bankAccount?._id,
      paymentMethod,
      amount: order.totalAmount,
      status: PAYMENT_STATUS.INITIATED,
      paidAt: /* @__PURE__ */ new Date()
    });
    await updateTransactionById(String(transactionId), { paymentId: payment._id });
    let respData = await createPaymentMaster({
      amc_order_ids: [transaction?.mfPurchaseOldReferenceId],
      bank_account_id: bankAccount?.oldBankAccountMasterId,
      payment_postback_url: fintech_primitives_default.POST_BACK_URLS.PURCHASE_SUCCESS,
      method: paymentMethod
    });
    if (respData && respData?.token_url) {
      await updatePayment(String(payment._id), { paymentMasterId: respData.id, tokenUrl: respData.token_url, status: PAYMENT_STATUS.PENDING });
      await updateMFOrder({
        id: transaction?.mfPurchaseReferenceId,
        state: ORDER_STATUS.CONFIRMED
      });
      return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, tokenUrl: respData.token_url });
    }
    next(new AppError("Payment initiation failed", import_http_status12.default.OK));
  } catch (error) {
    logger.error("CreatePayment error", error);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};
var GetOrderStatus = async (req, res, next) => {
  try {
    let { orderId } = req.params;
    if (String(orderId).startsWith(BUNDLE_ORDER_ID_PREFIX)) {
      const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
      if (!orders || orders.length === 0) {
        next(new AppError("Orders not found", import_http_status12.default.NOT_FOUND));
        return;
      }
      const paymentData = await getLastestPaymentByUniqueBundleOrderId(String(orderId));
      if (!paymentData) {
        next(new AppError("Payment not found", import_http_status12.default.NOT_FOUND));
        return;
      }
      const isOrderSuccess2 = orders.every((order2) => order2.status === ORDER_STATUS.SUCCESSFUL);
      const isPaymentPending2 = paymentData.status === PAYMENT_STATUS.PENDING;
      const isPaymentFailed2 = paymentData.status === PAYMENT_STATUS.FAILED;
      const isPaymentSuccess2 = paymentData.status === PAYMENT_STATUS.SUCCESS;
      return res.status(import_http_status12.default.OK).send({
        status: constants_default.SUCCESS,
        isPaymentPending: isPaymentPending2,
        isPaymentFailed: isPaymentFailed2,
        isPaymentSuccess: isPaymentSuccess2,
        isOrderSuccess: isOrderSuccess2
      });
    }
    let order = await getOrderById(orderId);
    let transaction = await getTransactionByOrderId(orderId);
    if (!transaction) {
      next(new AppError("Order does not exist", import_http_status12.default.BAD_REQUEST));
      return;
    }
    let paymentObj = transaction?.paymentId;
    let isOrderSuccess = order?.status === ORDER_STATUS.SUCCESSFUL;
    let isPaymentPending = paymentObj?.status === PAYMENT_STATUS.PENDING;
    let isPaymentFailed = paymentObj?.status === PAYMENT_STATUS.FAILED;
    let isPaymentSuccess = paymentObj?.status === PAYMENT_STATUS.SUCCESS;
    return res.status(import_http_status12.default.OK).send({
      status: constants_default.SUCCESS,
      isPaymentPending,
      isPaymentFailed,
      isPaymentSuccess,
      isOrderSuccess
    });
  } catch (err) {
    logger.error("GetOrderPaymentStatus error", err);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};
var CompleteLumpsumOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      next(new AppError("Missing orderId", import_http_status12.default.BAD_REQUEST));
      return;
    }
    if (String(orderId).startsWith(BUNDLE_ORDER_ID_PREFIX)) {
      const orders = await getOrdersByUniqueBundleOrderId(String(orderId));
      if (!orders || orders.length === 0) {
        next(new AppError("Orders not found", import_http_status12.default.NOT_FOUND));
        return;
      }
      const paymentData = await getLastestPaymentByUniqueBundleOrderId(String(orderId));
      if (!paymentData) {
        next(new AppError("Payment record not found", import_http_status12.default.NOT_FOUND));
        return;
      }
      if (paymentData.status !== PAYMENT_STATUS.SUCCESS) {
        const orderIds2 = orders.map((o) => String(o._id));
        await updateOrdersByIds(orderIds2, { status: ORDER_STATUS.FAILED });
        const transactions2 = await getTransactionsByOrderIds(orderIds2);
        for (const tx of transactions2) {
          await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.FAILED });
        }
        next(new AppError("Payment failed", import_http_status12.default.PAYMENT_REQUIRED));
        return;
      }
      const orderIds = orders.map((o) => String(o._id));
      await updateOrdersByIds(orderIds, { status: ORDER_STATUS.SUCCESSFUL });
      const transactions = await getTransactionsByOrderIds(orderIds);
      for (const tx of transactions) {
        await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.SUCCESS });
      }
      return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, isOrderComplete: true });
    }
    let transaction = await getTransactionByOrderId(String(orderId));
    let payment = transaction?.paymentId;
    if (!payment) {
      next(new AppError("Payment record not found", import_http_status12.default.NOT_FOUND));
      return;
    }
    let isPaymentSuccessful = false;
    if (payment && payment.status === PAYMENT_STATUS.SUCCESS) {
      isPaymentSuccessful = true;
    }
    if (!transaction) {
      next(new AppError("Transaction not found", import_http_status12.default.NOT_FOUND));
      return;
    }
    if (!isPaymentSuccessful) {
      await updateTransactionById(String(transaction._id), { status: TRANSACTION_STATUS.FAILED });
      await updateOrderById(String(orderId), { status: ORDER_STATUS.FAILED });
      next(new AppError("Payment failed", import_http_status12.default.PAYMENT_REQUIRED));
      return;
    }
    try {
      const updatedOrder = await updateOrderById(String(orderId), { status: ORDER_STATUS.SUCCESSFUL });
      await updateTransactionById(String(transaction._id), { status: TRANSACTION_STATUS.SUCCESS });
    } catch (e) {
      logger.error("Error updating transaction or holdings for tx", { txId: String(transaction._id), error: e });
    }
    return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, isOrderComplete: true });
  } catch (error) {
    logger.error("CompleteOrderAfterPayment error", error);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};
var RetryLumpsumPurchase = async (req, res, next) => {
  try {
    const { orderId, ip_address } = req.body;
    if (!orderId) {
      return res.status(import_http_status12.default.BAD_REQUEST).send({ message: "Missing orderId" });
    }
    const tx = await getTransactionByOrderId(String(orderId));
    if (!tx) {
      next(new AppError("No transactions found for order", import_http_status12.default.BAD_REQUEST));
      return;
    }
    const investor = await getProfileById(String(tx?.investorId));
    const fund = await getFundByISIN(String(tx?.fundId));
    if (!investor) return res.status(import_http_status12.default.NOT_FOUND).send({ message: "Investor profile not found" });
    if (!fund) return res.status(import_http_status12.default.NOT_FOUND).send({ message: "Fund not found" });
    let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor?._id || ""));
    const payload = {
      mf_investment_account: investmentAccount?.investaccountMasterId || "",
      scheme: fund.isin,
      amount: tx.amount,
      user_ip: ip_address
    };
    logger.info("Retrying Fintech Primitives MF order", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
    try {
      const respData = await createMFOrder(payload);
      logger.info("Fintech Primitives MF order retry response", respData);
      const externalRef = respData?.id || "";
      if (externalRef) {
        await updateTransactionById(String(tx._id), { mfPurchaseReferenceId: externalRef, status: TRANSACTION_STATUS.PENDING });
      }
      await updateOrderById(String(orderId), { status: ORDER_STATUS.SUBMITTED });
      return res.status(import_http_status12.default.OK).send({ status: constants_default.SUCCESS, orderId, transactionId: tx._id, remote: respData });
    } catch (err) {
      logger.error("Retry MF order call failed", err.response?.data || err.message || err);
      await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.FAILED });
      await updateOrderById(String(orderId), { status: ORDER_STATUS.FAILED });
      next(new AppError("Retry failed with third party", import_http_status12.default.BAD_GATEWAY));
    }
  } catch (error) {
    logger.error("RetryPurchase error", error);
    next(new AppError("Internal Server Error", import_http_status12.default.INTERNAL_SERVER_ERROR));
  }
};

// src/controller/mfPurchasePlan.ts
var import_http_status13 = __toESM(require("http-status"));

// src/models/transactionmasters/mandatemaster.ts
var import_mongoose_paginate_v210 = __toESM(require("mongoose-paginate-v2"));
var mongoose23 = db_default.getInstance();
var ObjectId8 = mongoose23.Types.ObjectId;
var mandateSchema = new mongoose23.Schema({
  investorId: { type: ObjectId8, ref: constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
  mandateName: { type: String },
  bankAccountId: { type: ObjectId8, ref: constants_default.RELATIONAL_DB_NAMES.BANK_ACCOUNTS },
  mandateType: { type: String, enum: Object.values(MANDATE_TYPE), default: MANDATE_TYPE.E_MANDATE },
  mandateReferenceId: { type: String },
  mandateOldReferenceId: { type: Number },
  maxAmount: { type: mongoose23.Schema.Types.Decimal128, default: MANDATE_MAX_LIMIT },
  status: { type: String, enum: Object.values(MANDATE_STATUS), default: MANDATE_STATUS.PENDING_AUTH },
  startDate: { type: Date },
  endDate: { type: Date },
  nextDebitDate: { type: Date }
}, { timestamps: true });
mandateSchema.plugin(import_mongoose_paginate_v210.default);
var MandateModel = mongoose23.model(constants_default.RELATIONAL_DB_NAMES.MANDATES, mandateSchema);
var createMandate = async (mandateObj) => {
  return await MandateModel.create(mandateObj);
};
var getMandatesByInvestorId = async (investorId) => {
  return await MandateModel.find({ investorId });
};
var getAllMandates = async () => {
  return await MandateModel.find({}).populate("bankAccountId");
};
var getMandateById = async (mandateId) => {
  return await MandateModel.findById(mandateId).populate("bankAccountId");
};
var getMandateByReferenceId = async (referenceId) => {
  return await MandateModel.findOne({ mandateReferenceId: referenceId }).populate("bankAccountId");
};
var updateMandate = async (mandateId, updateObj) => {
  return await MandateModel.findByIdAndUpdate(mandateId, updateObj, { new: true });
};
var updateMandateActive = async (mandateId) => {
  return await MandateModel.findByIdAndUpdate(mandateId, { status: MANDATE_STATUS.ACTIVE }, { new: true });
};
var deleteMandate = async (mandateId) => {
  return await MandateModel.findByIdAndDelete(mandateId);
};

// src/logic/purchase-plan.ts
var InitiateSIPPurchase = async (data) => {
  const { investorId, isin, amount, mandateId, frequency, totalInstallments, ipAddress } = data;
  const investor = await getProfileById(investorId);
  const fund = await getFundByISIN(isin);
  const mandate = await getMandateById(mandateId);
  const investmentAccount = await getInvestmentAccountByInvestorProfile(investorId);
  if (!investor) throw new Error("INVESTOR_NOT_FOUND");
  if (!fund) throw new Error("FUND_NOT_FOUND");
  if (!investmentAccount?.investaccountMasterId) throw new Error("INVESTMENT_ACCOUNT_REQUIRED");
  const payload = {
    mf_investment_account: investmentAccount.investaccountMasterId,
    scheme: fund.isin,
    amount,
    frequency,
    systematic: true,
    number_of_installments: totalInstallments,
    installment_day: frequency === SIP_FREQUENCY.DAILY ? null : 1,
    auto_generate_installments: true,
    user_ip: ipAddress,
    payment_method: PAYMENT_METHODS.MANDATE.toLowerCase(),
    payment_source: mandate?.mandateOldReferenceId
  };
  const apiResponse = await createPurchasePlanSIP(payload);
  return {
    apiResponse,
    investorInternalId: investor._id,
    fundInternalId: fund._id,
    mandateId,
    frequency,
    totalInstallments
  };
};
var FinalizeLocalSIPRecords = async (apiResponse, metadata) => {
  const { investorInternalId, fundInternalId, mandateId, frequency, totalInstallments } = metadata;
  try {
    const orderObj = {
      investorId: investorInternalId,
      orderType: ORDER_TYPE.SIP,
      totalAmount: apiResponse.amount,
      transactionPlanStatus: apiResponse.state,
      // Map directly from API response
      mfPurchasePlanReferenceId: apiResponse.id,
      sipDetails: {
        frequency,
        startDate: apiResponse.scheduled_on || /* @__PURE__ */ new Date(),
        totalInstallments,
        filledInstallments: 0,
        mandateId
      },
      items: [{ fundId: fundInternalId, amount: apiResponse.amount }]
    };
    const newOrder = await createOrder(orderObj);
    return {
      orderId: newOrder._id,
      externalId: apiResponse.id,
      status: apiResponse.state
    };
  } catch (err) {
    logger.error("Data integrity risk: SIP created externally but DB failed", err);
    throw new Error("LOCAL_SAVE_FAILED");
  }
};
var ProcessBatchSIPOrder = async (orders, { mandateId, investorId, ip_address }) => {
  const investor = await getProfileById(investorId);
  const mandate = await getMandateById(mandateId);
  if (!investor) throw new Error("INVESTOR_NOT_FOUND");
  let funds = await getIndividualFunds();
  let fundMap = /* @__PURE__ */ new Map();
  funds.map((val) => fundMap.set(val.isin, val._id.toString()));
  let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor._id));
  let mfSIPOrders = [];
  orders.map((val) => {
    mfSIPOrders.push({
      mf_investment_account: investmentAccount?.investaccountMasterId,
      scheme: val.isin,
      amount: val.amount,
      frequency: val.frequency,
      systematic: true,
      number_of_installments: val.totalInstallments,
      installment_day: val.frequency === SIP_FREQUENCY.DAILY ? null : 1,
      auto_generate_installments: true,
      user_ip: ip_address,
      payment_method: PAYMENT_METHODS.MANDATE.toLowerCase(),
      payment_source: mandate?.mandateOldReferenceId
    });
  });
  let mfSIP = await createBatchPurchasePlanSIP({
    mf_purchase_plans: mfSIPOrders
  });
  if (mfSIP.data && mfSIP.data.length) {
    mfSIP.data.map(async (order) => {
      let fundId = fundMap.get(order?.scheme);
      await FinalizeLocalSIPRecords(order, {
        fundInternalId: fundId,
        investorInternalId: investor._id,
        mandateId,
        frequency: order?.frequency,
        totalInstallments: order?.number_of_installments
      });
    });
  }
};

// src/controller/mfPurchasePlan.ts
var CreateSIP = async (req, res, next) => {
  try {
    const { investorId, isin, amount, mandateId, frequency, startDate, totalInstallments } = req.body;
    if (!investorId || !isin || !amount || !frequency || !startDate || !totalInstallments) {
      next(new AppError("Missing required fields: investorId, isin, amount, frequency, startDate, totalInstallments", import_http_status13.default.BAD_REQUEST));
      return;
    }
    const ip_address = req.headers.client_ip;
    let sipOrder = await InitiateSIPPurchase({
      amount,
      frequency,
      investorId,
      isin,
      mandateId,
      totalInstallments,
      ipAddress: ip_address
    });
    let localSIPOrder = {};
    if (sipOrder) {
      localSIPOrder = await FinalizeLocalSIPRecords(sipOrder.apiResponse, {
        investorInternalId: sipOrder.investorInternalId,
        fundInternalId: sipOrder.fundInternalId,
        mandateId,
        frequency,
        totalInstallments
      });
    }
    return res.status(import_http_status13.default.CREATED).send({ status: constants_default.SUCCESS, orderId: localSIPOrder?.orderId });
  } catch (error) {
    logger.error("BuySIP error", error);
    next(new AppError("Internal Server Error", import_http_status13.default.INTERNAL_SERVER_ERROR));
  }
};
var CreateBatchSIP = async (req, res, next) => {
  const { investorId, orders, mandateId } = req.body;
  const ip_address = req.headers.client_ip;
  try {
    await ProcessBatchSIPOrder(orders, { mandateId, investorId, ip_address });
    return res.status(import_http_status13.default.CREATED).send({ status: constants_default.SUCCESS });
  } catch (err) {
    logger.error("CreateBatchLumpsumPurchase error", err);
    next(new AppError("Internal Server Error", import_http_status13.default.INTERNAL_SERVER_ERROR));
  }
};
var PurchasePlanConsentUpdation = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      next(new AppError("Missing orderId", import_http_status13.default.BAD_REQUEST));
      return;
    }
    const order = await getOrderById(String(orderId));
    if (!order) {
      next(new AppError("Order not found", import_http_status13.default.NOT_FOUND));
      return;
    }
    if (order.isConsentUpdated) {
      return res.status(import_http_status13.default.OK).send({ status: constants_default.SUCCESS, orderId });
    }
    let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(String(order.investorId));
    let emailMaster = await getOneEmailMasterByInvestorId(String(order.investorId));
    await updatePurchasePlanSIP({
      id: order?.mfPurchasePlanReferenceId,
      state: TRANSACTION_PLAN_STATUS.CONFIRMED,
      consent: {
        email: emailMaster?.email,
        isd_code: fintech_primitives_default.INDIAN_ISD_CODE,
        mobile: phoneNumberMaster?.phoneNumber
      }
    });
    await updateOrderById(String(orderId), { isConsentUpdated: true });
    return res.status(import_http_status13.default.OK).send({ status: constants_default.SUCCESS, orderId });
  } catch (error) {
    logger.error("OrderConsentUpdation error", error);
    next(new AppError("Internal Server Error", import_http_status13.default.INTERNAL_SERVER_ERROR));
  }
};
var GetSIPForInvestors = async (req, res, next) => {
  try {
    const { investorId } = req.params;
    let sipPlans = await getSIPPlanOrdersForInvestor(investorId);
    let sipOrders = await getSIPOrdersForPlans(sipPlans.map((plan) => String(plan._id)));
    let transactionsBasedOnOrders = await getTransactionsByOrderIds(sipOrders.map((order) => String(order._id)));
    let transformedOrders = TransformSIPOrders(sipPlans, sipOrders, transactionsBasedOnOrders);
    return res.status(import_http_status13.default.OK).send({ status: constants_default.SUCCESS, sipOrders: transformedOrders });
  } catch (error) {
    logger.error("GetSIPForInvestors error", error);
    next(new AppError("Internal Server Error", import_http_status13.default.INTERNAL_SERVER_ERROR));
  }
};

// src/controller/mfRedemption.ts
var import_http_status14 = __toESM(require("http-status"));
var CreateRedemption = async (req, res, next) => {
  try {
    const { investorId, isin, amount, units } = req.body;
    const ip_address = req.headers.client_ip;
    if (!investorId || !isin || !amount) {
      next(new AppError("Missing required fields: investorId, isin, amount", import_http_status14.default.BAD_REQUEST));
      return;
    }
    const investor = await getProfileById(investorId);
    const fund = await getFundByISIN(isin);
    if (!investor) return next(new AppError("Investor profile not found", import_http_status14.default.NOT_FOUND));
    if (!fund) return next(new AppError("Fund not found", import_http_status14.default.NOT_FOUND));
    let folios = await allocateRedemptionAcrossFolios(String(investor._id), String(fund._id), amount);
    const orderObj = {
      investorId: investor._id,
      orderType: ORDER_TYPE.LUMPSUM,
      totalAmount: amount || 0,
      status: ORDER_STATUS.UNDER_REVIEW,
      redemptionDetails: {
        requestedUnits: units,
        requestedAmount: amount
      },
      items: [{ fundId: fund._id, amountToRedeem: amount || 0, unitsToRedeem: units || void 0 }]
    };
    const newOrder = await createOrder(orderObj);
    logger.info("Created local redemption order", { orderId: String(newOrder._id), investorId: String(investor._id), amount, units });
    const txObj = {
      orderId: newOrder._id,
      investorId: investor._id,
      fundId: fund._id,
      transactionType: TRANSACTION_TYPE.SELL,
      amount: amount || 0,
      units: units || void 0,
      status: TRANSACTION_STATUS.PENDING
    };
    const newTx = await createTransaction(txObj);
    logger.info("Created local redemption transaction", { transactionId: String(newTx._id), orderId: String(newOrder._id) });
    let investmentAccount = await getInvestmentAccountByInvestorProfile(String(investor?._id || ""));
    const payload = {
      mf_investment_account: investmentAccount?.investaccountMasterId || "",
      scheme: fund.isin,
      amount,
      units,
      folio_number: folios?.[0]?.folioNumber,
      user_ip: ip_address
    };
    logger.info("Calling Fintech Primitives create MF redemption", { endpoint: fintech_primitives_default.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });
    try {
      const respData = await createMFRedemption(payload);
      logger.info("Fintech Primitives MF redemption response", respData);
      const externalRef = respData?.id || "";
      const oldExternalRedId = respData?.old_id;
      if (externalRef) {
        await updateTransactionById(String(newTx._id), {
          mfRedemptionReferenceId: externalRef,
          status: TRANSACTION_STATUS.PENDING,
          mfRedemptionOldReferenceId: oldExternalRedId
        });
      }
      return res.status(import_http_status14.default.CREATED).send({ message: "Redemption order created", orderId: newOrder._id, transactionId: newTx._id });
    } catch (err) {
      logger.error("Fintech Primitives MF redemption call failed", err.response?.data || err.message || err);
      await updateTransactionById(String(newTx._id), { status: TRANSACTION_STATUS.FAILED });
      await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.FAILED });
      next(new AppError("Failed to place redemption with third party", import_http_status14.default.BAD_GATEWAY));
      return;
    }
  } catch (error) {
    logger.error("CreateRedemption error", error);
    return next(new AppError("Internal Server Error", import_http_status14.default.INTERNAL_SERVER_ERROR));
  }
};
var CompleteRedemption = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return next(new AppError("Missing orderId", import_http_status14.default.BAD_REQUEST));
    const tx = await getTransactionByOrderId(String(orderId));
    if (!tx) {
      return next(new AppError("Transaction not found for the given orderId", import_http_status14.default.BAD_REQUEST));
    }
    try {
      let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(String(tx?.investorId));
      let emailMaster = await getOneEmailMasterByInvestorId(String(tx?.investorId));
      await updateMFRedemption({
        id: tx.mfRedemptionReferenceId,
        state: ORDER_STATUS.CONFIRMED,
        consent: {
          email: emailMaster?.email,
          isd_code: fintech_primitives_default.INDIAN_ISD_CODE,
          mobile: phoneNumberMaster?.phoneNumber
        }
      });
      await updateOrderById(String(orderId), { isConsentUpdated: true });
    } catch (e) {
      logger.error("Error updating redemption transaction or holdings for tx", { txId: String(tx._id), error: e });
    }
    return res.status(import_http_status14.default.OK).send({ message: "Redemption completed and holdings updated" });
  } catch (error) {
    logger.error("CompleteRedemption error", error);
    return next(new AppError("Internal Server Error", import_http_status14.default.INTERNAL_SERVER_ERROR));
  }
};

// src/middleware/folio-defaults.ts
var import_http_status15 = __toESM(require("http-status"));
var CheckInvestorReadiness = async (req, res, next) => {
  try {
    const investorProfileId = req.headers.investorprofileid;
    if (!investorProfileId) {
      return next(new AppError("Missing investorProfileId in user context", import_http_status15.default.BAD_REQUEST));
    }
    let investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);
    if (!investmentAccount) {
      return next(new AppError("Investment account not found for investor", import_http_status15.default.BAD_REQUEST));
    }
    let folioDefaults = investmentAccount.folioDefaults || {};
    const missingFields = [];
    if (!folioDefaults.communicationAddress) missingFields.push("communicationAddress");
    if (!folioDefaults.communicationEmail) missingFields.push("communicationEmail");
    if (!folioDefaults.communicationPhone) missingFields.push("communicationPhone");
    if (!folioDefaults.payoutBankAccount) missingFields.push("payoutBankAccount");
    if (missingFields.length === 0) return next();
    const updates = {};
    if (missingFields.includes("communicationEmail")) {
      const email = await getOneEmailMasterByInvestorId(investorProfileId);
      const emailMasterId = email?.emailMasterId;
      if (emailMasterId) updates.communicationEmail = emailMasterId;
    }
    if (missingFields.includes("communicationPhone")) {
      const phone = await getOnePhoneNumberMasterByInvestorProfileId(investorProfileId);
      const phoneNumberMasterId = phone?.phoneNumberMasterId;
      if (phoneNumberMasterId) updates.communicationPhone = phoneNumberMasterId;
    }
    if (missingFields.includes("payoutBankAccount")) {
      const bank = await getOneBankAccountByInvestorProfile(investorProfileId);
      const bankAccountMasterId = bank?.bankAccountMasterId;
      if (bankAccountMasterId) updates.payoutBankAccount = bankAccountMasterId;
    }
    if (missingFields.includes("communicationAddress")) {
      const address = await getOneAddressByProfileId(investorProfileId);
      const addressMasterId = address?.addressMasterId;
      if (addressMasterId) updates.communicationAddress = addressMasterId;
    }
    if (Object.keys(updates).length > 0) {
      await updateInvestmentAccountMaster(String(investmentAccount?._id), { folioDefaults: { ...folioDefaults, ...updates } });
      await updateMfInvestmentAccount(investmentAccount?.investaccountMasterId || "", {
        folio_defaults: {
          communication_email_address: updates.communicationEmail || folioDefaults.communicationEmail || "",
          communication_mobile_number: updates.communicationPhone || folioDefaults.communicationPhone || "",
          communication_address: updates.communicationAddress || folioDefaults.communicationAddress || "",
          payout_bank_account: updates.payoutBankAccount || folioDefaults.payoutBankAccount || ""
        }
      });
      investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);
      folioDefaults = investmentAccount?.folioDefaults || {};
    }
    const stillMissing = [];
    if (!folioDefaults.communicationAddress) stillMissing.push("communicationAddress");
    if (!folioDefaults.communicationEmail) stillMissing.push("communicationEmail");
    if (!folioDefaults.communicationPhone) stillMissing.push("communicationPhone");
    if (!folioDefaults.payoutBankAccount) stillMissing.push("payoutBankAccount");
    if (stillMissing.length > 0) {
      return next(new AppError(`Investor folioDefaults incomplete: ${stillMissing.join(", ")}`, import_http_status15.default.BAD_REQUEST));
    }
    return next();
  } catch (err) {
    return next(err);
  }
};

// src/controller/ordermaster.ts
var import_http_status16 = __toESM(require("http-status"));
var GetPendingOrdersInvestor = async (req, res, next) => {
  const investorId = req.params.investorId;
  let pendingOrders = await getPendingOrdersForInvestors(investorId);
  let transactionsBasedOnOrders = await getTransactionsByOrderIds(pendingOrders.map((order) => String(order._id)));
  let transformedOrders = TransformPendingOrders(pendingOrders, transactionsBasedOnOrders);
  res.status(import_http_status16.default.OK).send({ message: constants_default.SUCCESS, orders: transformedOrders });
};
var GetLinkableOrdersForInvestor = async (req, res, next) => {
  const investorId = req.params.investorId;
  let linkableOrders = await getUnlinkedSuccessfulOrdersLumpsumForInvestor(investorId);
  let linkableSIPOrders = await getUnlinkedSuccessfulActiveOrdersSIPForInvestor(investorId);
  let transformedOrders = TransformLinkableOrders([...linkableOrders, ...linkableSIPOrders]);
  res.status(import_http_status16.default.OK).send({ message: constants_default.SUCCESS, orders: transformedOrders });
};

// src/controller/reports.ts
var import_http_status17 = __toESM(require("http-status"));
var FetchAndSyncInvestmentAccountReturns = async (req, res, next) => {
  const investorProfileId = req.params.investorId;
  if (!investorProfileId) {
    return next(new AppError("Investor profile ID is required", import_http_status17.default.BAD_REQUEST));
  }
  try {
    const investaccountGains = await SyncInvestmentAccountReturns(investorProfileId);
    res.status(import_http_status17.default.OK).send({
      message: constants_default.SUCCESS,
      data: investaccountGains
    });
  } catch (error) {
    return next(new AppError(error.message || "Failed to sync investment account returns", import_http_status17.default.INTERNAL_SERVER_ERROR));
  }
};
var FetchAndSyncSchemeWiseReturns = async (req, res, next) => {
  const investorProfileId = req.params.investorId;
  const tradedOnTo = req.query.tradedOnTo;
  if (!investorProfileId) {
    return next(new AppError("Investor profile ID is required", import_http_status17.default.BAD_REQUEST));
  }
  try {
    const schemeWiseReturns = await SyncSchemeWiseReturns(investorProfileId, tradedOnTo);
    res.status(import_http_status17.default.OK).send({
      message: constants_default.SUCCESS,
      data: schemeWiseReturns
    });
  } catch (error) {
    return next(new AppError(error.message || "Failed to sync scheme wise returns", import_http_status17.default.INTERNAL_SERVER_ERROR));
  }
};
var FetchAndSyncFundSchemeCategoryWiseAumSummary = async (req, res, next) => {
  const partner = req.query.partner || void 0;
  const tradedOnFrom = req.query.tradedOnFrom;
  const tradedOnTo = req.query.tradedOnTo;
  try {
    const fundSchemeWiseAum = await SyncFundSchemeCategoryWiseAumSummary(partner, tradedOnFrom, tradedOnTo);
    res.status(import_http_status17.default.OK).send({
      message: constants_default.SUCCESS,
      data: fundSchemeWiseAum
    });
  } catch (error) {
    return next(new AppError(error.message || "Failed to sync AUM summary", import_http_status17.default.INTERNAL_SERVER_ERROR));
  }
};

// src/router/mutual-funds.ts
var WITH_TOKEN2 = (router) => {
  router.get("/fetch/individual/funds", CatchAsync(GetIndividualMutualFunds));
  router.get("/fetch/bundled/funds", CatchAsync(GetBundleMutualFunds));
  router.get("/fetch/sips/:investorId", CatchAsync(GetSIPForInvestors));
  router.get("/fetch/pending/orders/:investorId", CatchAsync(GetPendingOrdersInvestor));
  router.get("/purchase/review/:orderId", CatchAsync(GetOrderReviewStatus));
  router.get("/fetch/order/status/:orderId", CatchAsync(GetOrderStatus));
  router.get("/fetch/orders/linkable/:investorId", CatchAsync(GetLinkableOrdersForInvestor));
  router.get("/reports/investment-returns/:investorId", cacheMiddleware(constants_default.REDIS_TIME_DURATIONS.ONE_DAY), CatchAsync(FetchAndSyncInvestmentAccountReturns));
  router.get("/reports/scheme-returns/:investorId", CatchAsync(FetchAndSyncSchemeWiseReturns));
  router.get("/reports/fund-scheme-aum", CatchAsync(FetchAndSyncFundSchemeCategoryWiseAumSummary));
  router.post("/purchase/lumpsum", CheckInvestorReadiness, CatchAsync(CreateLumpsumPurchase));
  router.post("/batch/purchase/lumpsum", CheckInvestorReadiness, CatchAsync(CreateBatchLumpsumOrder));
  router.post("/purchase/complete", CatchAsync(CompleteLumpsumOrder));
  router.post("/purchase/retry", CatchAsync(RetryLumpsumPurchase));
  router.post("/purchase/sip", CheckInvestorReadiness, CatchAsync(CreateSIP));
  router.post("/batch/purchase/sip", CheckInvestorReadiness, CatchAsync(CreateBatchSIP));
  router.post("/redemption/create", CheckInvestorReadiness, CatchAsync(CreateRedemption));
  router.post("/redemption/complete", CatchAsync(CompleteRedemption));
  router.post("/purchase/payment", CatchAsync(CreatePayment));
  router.patch("/purchase/consent", CatchAsync(OrderConsentUpdation));
  router.patch("/sip/consent", CatchAsync(PurchasePlanConsentUpdation));
};
var mutual_funds_default = { WITH_TOKEN: WITH_TOKEN2 };

// src/controller/investor.ts
var import_http_status18 = __toESM(require("http-status"));

// src/logic/investors.ts
var TransformRawMandateData = (mandate) => {
  return {
    id: mandate._id,
    mandateType: mandate.mandateType,
    mandateName: mandate.mandateName,
    bankAccountId: mandate.bankAccountId?._id,
    bankAccountName: mandate.bankAccountId?.bankName,
    bankAccountNumber: mandate.bankAccountId?.accountNumber,
    maxAmount: parseFloat(mandate.maxAmount),
    isActive: mandate.status === MANDATE_STATUS.ACTIVE,
    startDate: formatISODate(mandate.startDate),
    endDate: formatISODate(mandate.endDate)
  };
};
var TransformUsersToInvestorProfiles = async (data) => {
  let bankAccounts = await getBankAccounts();
  let mandates = await getAllMandates();
  let addresses = await getAllAddresses();
  let emails = await getAllEmails();
  let phoneNumbers = await getAllPhoneNumbers();
  let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds(data.map((val) => val._id));
  let investmentAccountReports = await getInvestmentAccountReportsByMFInvestmentAccountIds(investmountAccounts.map((val) => val._id));
  let investAccountMap = /* @__PURE__ */ new Map();
  investmountAccounts.forEach((inv) => {
    investAccountMap.set(inv.investorProfileId.toString(), inv._id.toString());
  });
  let investors = data.map((val) => {
    let userBankAccounts = bankAccounts.filter((bankAccount) => bankAccount.investorProfileId.toString() === val._id.toString());
    let userMandates = mandates.filter((mandate) => mandate.investorId.toString() === val._id.toString());
    let userAddresses = addresses.find((address) => address.investorProfileId.toString() === val._id.toString());
    let userEmails = emails.filter((email) => email.investorProfileId.toString() === val._id.toString());
    let userPhoneNumbers = phoneNumbers.filter((phoneNumber) => phoneNumber.investorProfileId.toString() === val._id.toString());
    let userInfoObj = val.userType === constants_default.RELATIONAL_DB_NAMES.MEMBERS ? {
      id: val._id,
      name: val.name,
      profileImage: val.userInfo?.profileImage?.storageKey
    } : {
      id: val._id,
      name: val.name,
      profileImage: val.userInfo?.profileImage?.storageKey
    };
    let mfInvestmentAccountId = investAccountMap.get(val._id.toString());
    let investAccountInfo = investmentAccountReports.find((inv) => inv.mfInvestmentAccountId.toString() === mfInvestmentAccountId);
    return {
      ...userInfoObj,
      pan: val.pan,
      isPanVerified: val.isPANVerified,
      address: userAddresses ? {
        id: userAddresses._id,
        addressLine1: userAddresses.addressLine1,
        addressLine2: userAddresses.addressLine2,
        city: userAddresses.city,
        state: userAddresses.state,
        country: userAddresses.country,
        postalCode: userAddresses.postalCode,
        natureOfAddress: userAddresses.natureOfAddress
      } : null,
      isMember: val.userType === constants_default.RELATIONAL_DB_NAMES.MEMBERS,
      emails: userEmails.map((email) => ({
        id: email._id,
        email: email.email,
        isVerified: email.isVerified,
        isPrimary: email.isPrimary
      })),
      phones: userPhoneNumbers.map((phoneNumber) => ({
        id: phoneNumber._id,
        phoneNumber: phoneNumber.phoneNumber,
        isd: phoneNumber.isd,
        isVerified: phoneNumber.isVerified,
        isPrimary: phoneNumber.isPrimary
      })),
      dateOfBirth: formatISODate(val.dateOfBirth),
      investedAmount: investAccountInfo?.investaccountGains?.investedAmount || 0,
      currentValue: investAccountInfo?.investaccountGains?.currentValue || 0,
      change: investAccountInfo?.investaccountGains?.unrealizedGain || 0,
      percentChange: investAccountInfo?.investaccountGains?.absoluteReturn || 0,
      xirr: investAccountInfo?.investaccountGains?.xirr || 0,
      banks: userBankAccounts.map((bankAccount) => ({
        id: bankAccount._id,
        primaryAccountHolderName: bankAccount.primaryAccountHolderName,
        bankName: bankAccount.bankName,
        ifscCode: bankAccount.ifscCode,
        branchName: bankAccount.branchName,
        accountNumber: bankAccount.accountNumber,
        isVerified: bankAccount.isVerified,
        isPrimary: bankAccount.isPrimary
      })),
      mandates: userMandates.map((mandate) => {
        return TransformRawMandateData(mandate);
      })
    };
  });
  return investors;
};

// src/controller/investor.ts
var GetInvestors = async (req, res, next) => {
  let { clientId } = req.user;
  let investors = await getInvestorProfilesByClientId(clientId);
  investors = await TransformUsersToInvestorProfiles(investors);
  res.status(import_http_status18.default.OK).send({ message: constants_default.SUCCESS, investors });
};
var GetStats = async (req, res, next) => {
  let { clientId } = req.user;
  let investors = await getInvestorProfilesByClientId(clientId);
  let investments = await getTotalInvestmentByInvestorIds(investors.map((val) => val._id));
  let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds(investors.map((val) => val._id));
  let investmentAccountReports = await getInvestmentAccountReportsByMFInvestmentAccountIds(investmountAccounts.map((val) => val._id));
  let totalInvestmentAmount = investmentAccountReports.reduce((acc, val) => acc + val.investaccountGains.investedAmount, 0);
  let totalCurrentValue = investmentAccountReports.reduce((acc, val) => acc + val.investaccountGains.currentValue, 0);
  let totalUnrealizedGain = investmentAccountReports.reduce((acc, val) => acc + val.investaccountGains.unrealizedGain, 0);
  let totalAbsoluteReturn = investmentAccountReports.reduce((acc, val) => acc + val.investaccountGains.absoluteReturn, 0);
  let totalCagr = investmentAccountReports.reduce((acc, val) => acc + val.investaccountGains.cagr, 0);
  let totalXirr = investmentAccountReports.reduce((acc, val) => acc + val.investaccountGains.xirr, 0);
  let stats = {
    totalInvestors: investors.length,
    totalInvestments: totalInvestmentAmount,
    totalCurrentValue,
    change: totalUnrealizedGain,
    percentChange: totalAbsoluteReturn,
    totalXirr
  };
  res.status(import_http_status18.default.OK).send({ message: constants_default.SUCCESS, stats });
};
var GetInvestorProfileCompletionStatus = async (req, res, next) => {
  const _id = req.params.investorId;
  if (!_id) {
    next(new AppError("Please provide valid member id", import_http_status18.default.BAD_REQUEST));
    return;
  }
  const investorProfile = await getProfileById(_id);
  let completion = null;
  if (investorProfile) {
    completion = await CalculateProfileCompletion(String(investorProfile._id));
  }
  res.status(import_http_status18.default.OK).send({ message: constants_default.SUCCESS, completion });
};

// src/router/investor.ts
var WITH_TOKEN3 = (router) => {
  router.get("/get/investors", GetInvestors);
  router.get("/get/stats", GetStats);
  router.get("/get/investor/profile/completion/:investorId", GetInvestorProfileCompletionStatus);
};
var investor_default = { WITH_TOKEN: WITH_TOKEN3 };

// src/controller/bank-accounts.ts
var import_http_status19 = __toESM(require("http-status"));

// src/utils/investment/bank-accounts.ts
async function createBankAccount(payload) {
  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintech_primitives_default.ENDPOINTS.CREATE_BANK_ACCOUNT,
      { ...payload }
    );
    if (res && res.data) return res.data;
  } catch (err) {
    logger.error("Error creating bank account:", err.response?.data || err.message || err);
    throw new Error("Failed to create bank account");
  }
}

// src/logic/bank-accounts.ts
async function InitializeMfInvestmentAccountIfNotPresent(investorProfileId, investorProfileIdDb) {
  try {
    if (!investorProfileId) throw new Error("Missing investor profile id");
    let mfInvestmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileIdDb);
    if (mfInvestmentAccount) return;
    let resInvestmentAccount = await createMfInvestmentAccount({
      primary_investor: investorProfileId,
      holding_pattern: INVESTOR_HOLDING_TYPE.SINGLE
    });
    if (resInvestmentAccount && resInvestmentAccount.id) {
      await createInvestmentAccountMaster({
        investaccountMasterId: resInvestmentAccount.id,
        investorProfileId: investorProfileIdDb,
        holdingPattern: INVESTOR_HOLDING_TYPE.SINGLE
      });
    }
  } catch (error) {
    logger.error("Error initializing mf investment account master:", error);
    throw error;
  }
}
async function InitializeBankAccountMaster(investorProfileId, investorProfileIdDb, bankAccountObj) {
  try {
    if (!investorProfileId) throw new Error("Missing investor profile id");
    let investorObj = {};
    let resBankAccount = await createBankAccount({
      profile: investorProfileId,
      primary_account_holder_name: bankAccountObj.primaryAccountHolderName,
      account_number: bankAccountObj.accountNumber,
      type: TYPE_OF_BANK_ACCOUNT.SAVINGS,
      ifsc_code: bankAccountObj.ifscCode
    });
    if (resBankAccount && resBankAccount.id) {
      const existingBanks = await bankaccountmaster_default.find({ investorProfileId: db_default.getObjectId(investorProfileIdDb) });
      const isPrimary = existingBanks.length === 0;
      investorObj = await createBankAccountMaster({
        bankAccountMasterId: resBankAccount.id,
        oldBankAccountMasterId: resBankAccount.old_id,
        investorProfileId: investorProfileIdDb,
        primaryAccountHolderName: bankAccountObj.primaryAccountHolderName,
        accountNumber: bankAccountObj.accountNumber,
        ifscCode: bankAccountObj.ifscCode,
        bankName: bankAccountObj.bankName,
        branchName: bankAccountObj.branchName,
        typeOfAccount: TYPE_OF_BANK_ACCOUNT.SAVINGS,
        isPrimary
      });
    }
    await InitializeMfInvestmentAccountIfNotPresent(investorProfileId, investorProfileIdDb);
    await SyncFolioDefaults(investorProfileIdDb);
    return investorObj;
  } catch (error) {
    logger.error("Error initializing bank account master:", error);
    throw error;
  }
}

// src/controller/bank-accounts.ts
var GetBankAccountsByInvestorProfile = async (req, res, next) => {
  let { investorprofile: investorProfileId } = req.params;
  let bankaccounts = await getInvestorProfiles(investorProfileId);
  res.status(import_http_status19.default.OK).send({ message: constants_default.SUCCESS, bankaccounts });
};
var CreateBankAccounts = async (req, res, next) => {
  let { investorprofileId, bankaccountObj } = req.body;
  console.log("Received request to create bank account with data:", { investorprofileId, bankaccountObj });
  let profile = await getProfileById(investorprofileId);
  if (!profile) {
    next(new AppError("No profile found", import_http_status19.default.BAD_REQUEST));
    return;
  }
  let bankaccount = await InitializeBankAccountMaster(profile.investorProfileId || "", investorprofileId, bankaccountObj);
  res.status(import_http_status19.default.OK).send({ message: constants_default.SUCCESS, bankaccount });
};
var UpdateBankAccounts = async (req, res, next) => {
  next(new AppError("Editing bank accounts is not supported. Please delete and add a new one.", import_http_status19.default.BAD_REQUEST));
};
var SetPrimaryBankAccount = async (req, res, next) => {
  try {
    const { bankId } = req.params;
    const { investorProfileId } = req.body;
    if (!bankId || !investorProfileId) {
      throw new AppError("bankId and investorProfileId are required", import_http_status19.default.BAD_REQUEST);
    }
    await bankaccountmaster_default.updateMany(
      { investorProfileId: db_default.getObjectId(investorProfileId) },
      { $set: { isPrimary: false } }
    );
    await bankaccountmaster_default.findByIdAndUpdate(bankId, { $set: { isPrimary: true } });
    await SyncFolioDefaults(investorProfileId);
    res.status(import_http_status19.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};
var DeleteBankAccount = async (req, res, next) => {
  try {
    const bankId = req.params.bankId;
    const { investorProfileId } = req.body;
    if (!bankId || !investorProfileId) {
      throw new AppError("bankId and investorProfileId are required", import_http_status19.default.BAD_REQUEST);
    }
    const bankAccount = await getBankAccountById(bankId);
    if (bankAccount?.isPrimary) {
      throw new AppError("Cannot delete primary bank account. Please set another bank account as primary first.", import_http_status19.default.BAD_REQUEST);
    }
    await bankaccountmaster_default.findByIdAndDelete(bankId);
    await SyncFolioDefaults(investorProfileId);
    res.status(import_http_status19.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};

// src/router/bank-accounts.ts
var WITH_TOKEN4 = (router) => {
  router.get("/get/bankaccounts/by/investor/:investorprofile", CatchAsync(GetBankAccountsByInvestorProfile));
  router.post("/create/bankaccount", CatchAsync(CreateBankAccounts));
  router.put("/update/bankaccount/:accountNumber", zod_validate_default(CreateBankAccountValidateSchema), CatchAsync(UpdateBankAccounts));
  router.patch("/update/bankaccount/primary/:bankId", CatchAsync(SetPrimaryBankAccount));
  router.delete("/delete/bankaccount/:bankId", CatchAsync(DeleteBankAccount));
};
var bank_accounts_default = { WITH_TOKEN: WITH_TOKEN4 };

// src/controller/holding.ts
var import_http_status20 = __toESM(require("http-status"));

// src/logic/holdings.ts
var TransformRawHoldings = async (rawHoldings, investorId) => {
  const totalPortfolioValue = rawHoldings.reduce((acc, curr) => {
    const amt = parseFloat(curr.investedAmount) || 0;
    return acc + amt;
  }, 0);
  const [schemeWiseReports, goals] = await Promise.all([
    SyncSchemeWiseReturns(investorId),
    getGoalsByInvestorId(investorId)
  ]);
  const linkedOrders = await getOrdersLinkedWithGoals(goals.map((g) => String(g._id)));
  const isinGoalMap = /* @__PURE__ */ new Map();
  linkedOrders.forEach((order) => {
    const goal = goals.find((g) => String(g._id) === String(order.goalId));
    if (goal && order.items && order.items.length > 0) {
      order.items.forEach((item) => {
        if (item.fundId && item.fundId.isin) {
          isinGoalMap.set(item.fundId.isin, goal.goalName);
        }
      });
    }
  });
  return rawHoldings.map((holding) => {
    const amount = parseFloat(holding.investedAmount || holding.amount) || 0;
    const isin = holding.fundId.isin || "";
    const allocationPercentage = totalPortfolioValue > 0 ? parseFloat((amount / totalPortfolioValue * 100).toFixed(2)) : 0;
    let report = schemeWiseReports.find((val) => val.isin === isin);
    return {
      fund: holding.fundId.schemeName || "",
      isin,
      category: (holding.fundId.category || "").toUpperCase(),
      subCategory: (holding.fundId.subCategory || "").toUpperCase(),
      logo: holding.fundId.amcId?.image || "",
      allocationPercentage,
      invested: report?.investedAmount || 0,
      currentValue: report?.currentValue || 0,
      percentageChange: report?.absoluteReturn || 0,
      changeValue: report?.unrealizedGain || 0,
      lastUpdated: holding.lastUpdatedDate || null,
      isLinkedToGoal: isinGoalMap.has(isin),
      goalName: isinGoalMap.get(isin) || ""
    };
  });
};

// src/controller/holding.ts
var GetHoldingsInvestor = async (req, res, next) => {
  const investorId = req.params.investorid;
  let rawHoldings = await getHoldingsByInvestorId(investorId);
  let transformedHoldings = await TransformRawHoldings(rawHoldings, investorId);
  res.status(import_http_status20.default.OK).send({ message: constants_default.SUCCESS, holdings: transformedHoldings });
};

// src/router/holdings.ts
var WITH_TOKEN5 = (router) => {
  router.get("/get/holdings/investor/:investorid", GetHoldingsInvestor);
};
var holdings_default = { WITH_TOKEN: WITH_TOKEN5 };

// src/controller/transactions.ts
var import_http_status21 = __toESM(require("http-status"));

// src/logic/transactions.ts
var TransformRawTransactions = (rawTransactions) => {
  return rawTransactions.map((transaction) => {
    return {
      fund: transaction.fundId.schemeName || "",
      amcLogo: transaction?.fundId?.amcId?.image || "",
      amount: parseFloat(transaction.amount) || 0,
      orderType: transaction?.orderId?.orderType || "",
      date: transaction.placedAt || null,
      status: transaction.status || "",
      isBuy: transaction.transactionType === TRANSACTION_TYPE.BUY,
      paymentMethod: transaction?.paymentId?.paymentMethod || ""
    };
  });
};

// src/controller/transactions.ts
var GetTransactionsInvestor = async (req, res, next) => {
  const investorId = req.params.investorid;
  const rawTransactions = await getTransactionsByInvestorId(investorId);
  const transformedTransactions = TransformRawTransactions(rawTransactions);
  res.status(import_http_status21.default.OK).send({ message: constants_default.SUCCESS, transactions: transformedTransactions });
};

// src/router/transactions.ts
var WITH_TOKEN6 = (router) => {
  router.get("/get/transactions/investor/:investorid", GetTransactionsInvestor);
};
var transactions_default = { WITH_TOKEN: WITH_TOKEN6 };

// src/controller/mandate.ts
var import_http_status22 = __toESM(require("http-status"));

// src/utils/transactions/mandate.ts
var CREATE_MANDATE_ENDPOINT = fintech_primitives_default.ENDPOINTS.CREATE_MANDATE;
var GET_MANDATE_ENDPOINT = fintech_primitives_default.ENDPOINTS.GET_MANDATE;
var GET_ALL_MANDATES_ENDPOINT = fintech_primitives_default.ENDPOINTS.GET_ALL_MANDATES;
var CANCEL_MANDATE_ENDPOINT = fintech_primitives_default.ENDPOINTS.CANCEL_MANDATE;
var AUTHORIZE_MANDATE_ENDPOINT = fintech_primitives_default.ENDPOINTS.AUTHORIZE_MANDATE;
async function createMandateMaster(payload) {
  try {
    logger.info("Calling Fintech Primitives create mandate", { endpoint: CREATE_MANDATE_ENDPOINT, payload });
    const resp = await FintechPrimitivesServiceClient.post(CREATE_MANDATE_ENDPOINT, payload);
    logger.info("Fintech Primitives mandate create response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error creating mandate:", error.response?.data || error.message || error);
    throw new Error("Failed to create mandate");
  }
}
async function authorizeMandate(payload) {
  try {
    logger.info("Calling Fintech Primitives authorize mandate", { endpoint: AUTHORIZE_MANDATE_ENDPOINT, payload });
    const resp = await FintechPrimitivesServiceClient.post(AUTHORIZE_MANDATE_ENDPOINT, payload);
    logger.info("Fintech Primitives mandate authorize response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error authorizing mandate:", error.response?.data || error.message || error);
    throw new Error("Failed to authorize mandate");
  }
}
async function cancelMandate(id) {
  try {
    logger.info("Calling Fintech Primitives cancel mandate", { endpoint: CANCEL_MANDATE_ENDPOINT(id) });
    const resp = await FintechPrimitivesServiceClient.post(CANCEL_MANDATE_ENDPOINT(id));
    logger.info("Fintech Primitives mandate cancel response", resp.data);
    return resp.data;
  } catch (error) {
    logger.error("Error cancelling mandate:", error.response?.data || error.message || error);
    throw new Error("Failed to cancel mandate");
  }
}
function generateMandateDatesBasedOnYear(years = 15) {
  const now = /* @__PURE__ */ new Date();
  const startDate = new Date(now);
  const endDate = new Date(now);
  endDate.setFullYear(endDate.getFullYear() + years);
  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString()
  };
}

// src/controller/mandate.ts
var CreateMandate = async (req, res, next) => {
  try {
    let { investorId, mandateName, bankAccountId, maxAmount } = req.body;
    if (!investorId || !bankAccountId || !mandateName || !maxAmount) {
      next(new AppError("Please provide all required fields", import_http_status22.default.BAD_REQUEST));
      return;
    }
    const { startDate, endDate } = generateMandateDatesBasedOnYear();
    const mandate = await createMandate({
      investorId,
      mandateName,
      bankAccountId,
      maxAmount,
      startDate,
      endDate
    });
    let bankAccount = await getBankAccountById(bankAccountId);
    if (!bankAccount) {
      next(new AppError("Invalid bank account", import_http_status22.default.BAD_REQUEST));
      return;
    }
    let respData = await createMandateMaster({
      mandate_type: MANDATE_TYPE.E_MANDATE,
      bank_account_id: bankAccount?.oldBankAccountMasterId,
      mandate_limit: maxAmount,
      provider_name: fintech_primitives_default.MANDATE_THIRD_PARTY_PROVIDER
    });
    console.log("Create Mandate Response from Fintech Primitives:", respData);
    if (respData && respData.id) {
      await updateMandate(String(mandate._id), { mandateReferenceId: respData.mandate_ref, mandateOldReferenceId: respData.id });
    }
    let mandateObj = TransformRawMandateData(mandate);
    res.status(import_http_status22.default.OK).send({ message: constants_default.SUCCESS, mandate: mandateObj });
  } catch (err) {
    console.log("Error creating mandate:", err);
    next(new AppError("Failed to create mandate", import_http_status22.default.BAD_REQUEST));
  }
};
var GetMandatesByInvestorId = async (req, res, next) => {
  const investorId = req.params.investorId;
  if (!investorId) {
    next(new AppError("Please provide valid investor id", import_http_status22.default.BAD_REQUEST));
    return;
  }
  try {
    const mandates = await getMandatesByInvestorId(investorId);
    const transformedMandates = mandates.map((mandate) => TransformRawMandateData(mandate));
    res.status(import_http_status22.default.OK).send({ message: constants_default.SUCCESS, mandates: transformedMandates });
  } catch (err) {
    next(new AppError("Failed to fetch mandates", import_http_status22.default.BAD_REQUEST));
  }
};
var GetMandateById = async (req, res, next) => {
  const _id = req.params.mandateId;
  if (!_id) {
    next(new AppError("Please provide valid mandate id", import_http_status22.default.BAD_REQUEST));
    return;
  }
  try {
    const mandate = await getMandateById(_id);
    const transformedMandate = TransformRawMandateData(mandate);
    res.status(import_http_status22.default.OK).send({ message: constants_default.SUCCESS, mandate: transformedMandate });
  } catch (err) {
    next(new AppError("Failed to fetch mandate", import_http_status22.default.BAD_REQUEST));
  }
};
var AuthorizeMandate = async (req, res, next) => {
  const { mandateId } = req.body;
  console.log("AuthorizeMandate called with mandateId:", mandateId, req.body);
  if (!mandateId) {
    next(new AppError("Please provide valid mandate id", import_http_status22.default.BAD_REQUEST));
    return;
  }
  try {
    let mandate = await getMandateById(mandateId);
    let respData = await authorizeMandate({
      mandate_id: mandate?.mandateOldReferenceId,
      payment_postback_url: fintech_primitives_default.POST_BACK_URLS.MANDATE_SUCCESS
    });
    if (respData && respData.token_url) {
      res.status(import_http_status22.default.OK).send({ message: constants_default.SUCCESS, authorizationUrl: respData.token_url });
      return;
    }
    next(new AppError("Failed to authorize mandate", import_http_status22.default.BAD_REQUEST));
  } catch (err) {
    next(new AppError("Failed to authorize mandate", import_http_status22.default.BAD_REQUEST));
  }
};
var CancelMandate = async (req, res, next) => {
  const _id = req.params.mandateId;
  if (!_id) {
    next(new AppError("Please provide valid mandate id", import_http_status22.default.BAD_REQUEST));
    return;
  }
  try {
    let mandate = await getMandateById(_id);
    if (!mandate) {
      next(new AppError("Mandate not found", import_http_status22.default.NOT_FOUND));
      return;
    }
    let activeSIPOrders = await getActiveSIPOrdersByMandateId(_id);
    if (activeSIPOrders && activeSIPOrders.length > 0) {
      next(new AppError("Cannot cancel mandate. It is linked to one or more active purchase plans.", import_http_status22.default.BAD_REQUEST));
      return;
    }
    if (mandate.mandateOldReferenceId) {
      await cancelMandate(mandate.mandateOldReferenceId.toString());
    }
    await deleteMandate(_id);
    res.status(import_http_status22.default.OK).send({ message: constants_default.SUCCESS });
  } catch (err) {
    next(new AppError(err.message || "Failed to cancel mandate", import_http_status22.default.BAD_REQUEST));
  }
};

// src/router/mandate.ts
var WITH_TOKEN7 = (router) => {
  router.post("/mandate/create", CreateMandate);
  router.get("/mandate/get/all/:investorId", GetMandatesByInvestorId);
  router.get("/mandate/get/:mandateId", GetMandateById);
  router.post("/mandate/authorize", AuthorizeMandate);
  router.post("/mandate/cancel/:mandateId", CancelMandate);
};
var mandate_default = { WITH_TOKEN: WITH_TOKEN7 };

// src/controller/addressesmaster.ts
var import_http_status23 = __toESM(require("http-status"));
var CreateAddress = async (req, res, next) => {
  const { investorprofileId, addressObj } = req.body;
  let investorProfile = await getProfileById(investorprofileId);
  if (!investorProfile) {
    next(new AppError("Investor Profile Not Found!", import_http_status23.default.BAD_REQUEST));
    return;
  }
  try {
    let address = await InitializeAddressMaster(investorProfile?.investorProfileId || "", investorprofileId, addressObj);
    if (!address) {
      next(new AppError("Error while adding address!", import_http_status23.default.INTERNAL_SERVER_ERROR));
      return;
    }
    res.status(import_http_status23.default.OK).send({ message: constants_default.SUCCESS, address });
  } catch (error) {
    logger.error("Error in CreateAddress", error.response?.data || error.message);
    next(new AppError("Error while adding address!", import_http_status23.default.INTERNAL_SERVER_ERROR));
  }
};
var DeleteAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { investorProfileId } = req.body;
    if (!addressId || !investorProfileId) {
      throw new AppError("addressId and investorProfileId are required", import_http_status23.default.BAD_REQUEST);
    }
    await addressmaster_default.findByIdAndDelete(addressId);
    await SyncFolioDefaults(investorProfileId);
    res.status(import_http_status23.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};

// src/router/address.ts
var WITH_TOKEN8 = (router) => {
  router.post("/create/address", zod_validate_default(CreateAddressValidateSchema), CatchAsync(CreateAddress));
  router.delete("/delete/address/:addressId", CatchAsync(DeleteAddress));
};
var address_default = { WITH_TOKEN: WITH_TOKEN8 };

// src/controller/goals.ts
var import_http_status24 = __toESM(require("http-status"));
var CreateGoal = async (req, res, next) => {
  const { investorId, goalName, goalCategory, targetAmount, targetDate, orderIds } = req.body;
  let goal = await createGoal({ investorId, goalName, goalCategory, targetAmount, targetDate });
  console.log("ORDER IDS", orderIds);
  if (orderIds && orderIds.length > 0) {
    await assignGoalToOrders(orderIds, String(goal._id));
  }
  res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, goal });
};
var GetTotalGoalsForInvestor = async (req, res, next) => {
  const investorId = req.params.investorid;
  let goals = await getActiveGoalsByInvestorId(investorId);
  let totalGoalAmount = goals.reduce((acc, goal) => acc + goal.targetAmount, 0);
  let totalSavedAmount = goals.reduce((acc, goal) => acc + goal.currentAmount, 0);
  res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, totalGoals: goals.length, totalGoalAmount, totalSavedAmount });
};
var GetGoalById = async (req, res, next) => {
  const goalId = req.params.goalid;
  let goal = await getGoalById(goalId);
  let orders = await getOrdersByGoalIds([goalId]);
  let transformedGoals = TransformGoalsOrders([goal], orders);
  res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, goal: transformedGoals[0] });
};
var GetGoals = async (req, res, next) => {
  const investorId = req.params.investorid;
  let goals = await getActiveGoalsByInvestorId(investorId);
  let orders = await getOrdersLinkedWithGoals(goals.map((g) => String(g._id)));
  let transformedGoals = TransformGoalsOrders(goals, orders);
  res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, goals: transformedGoals });
};
var GetAchievedGoals = async (req, res, next) => {
  const investorId = req.params.investorid;
  let goals = await getAchievedGoalsByInvestorId(investorId);
  let orders = await getOrdersLinkedWithGoals(goals.map((g) => String(g._id)));
  let transformedGoals = TransformGoalsOrders(goals, orders);
  res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, goals: transformedGoals });
};
var UpdateGoalOrders = async (req, res, next) => {
  const goalId = req.params.goalid;
  const { linkOrderIds, unlinkOrderIds } = req.body;
  if (!goalId) {
    return next(new AppError("Goal ID is required", import_http_status24.default.BAD_REQUEST));
  }
  try {
    if (unlinkOrderIds && unlinkOrderIds.length > 0) {
      await unassignOrdersFromGoal(unlinkOrderIds, goalId);
    }
    if (linkOrderIds && linkOrderIds.length > 0) {
      await assignGoalToOrders(linkOrderIds, goalId);
    }
    const goal = await getGoalById(goalId);
    const orders = await getOrdersByGoalIds([goalId]);
    const transformedGoals = TransformGoalsOrders([goal], orders);
    res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, goal: transformedGoals[0] });
  } catch (error) {
    return next(new AppError(error.message || "Failed to update goal assignments", import_http_status24.default.INTERNAL_SERVER_ERROR));
  }
};
var UpdateGoalTargetDate = async (req, res, next) => {
  const goalId = req.params.goalid;
  const { targetDate } = req.body;
  if (!goalId || !targetDate) {
    return next(new AppError("Goal ID and new Target Date are universally required.", import_http_status24.default.BAD_REQUEST));
  }
  try {
    const updatedGoal = await updateGoalById(goalId, { targetDate: new Date(targetDate), isOverdue: false });
    if (!updatedGoal) {
      return next(new AppError("Could not find requested goal", import_http_status24.default.NOT_FOUND));
    }
    const orders = await getOrdersByGoalIds([goalId]);
    const transformedGoals = TransformGoalsOrders([updatedGoal], orders);
    res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, goal: transformedGoals[0] });
  } catch (error) {
    return next(new AppError(error.message || "Failed to update goal target date.", import_http_status24.default.INTERNAL_SERVER_ERROR));
  }
};
var CancelGoal = async (req, res, next) => {
  const goalId = req.params.goalid;
  if (!goalId) {
    return next(new AppError("Goal ID is required.", import_http_status24.default.BAD_REQUEST));
  }
  try {
    let goal = await getGoalById(goalId);
    if (!goal) {
      return next(new AppError("Could not find requested goal", import_http_status24.default.NOT_FOUND));
    }
    await finalizeGoalSnapshot(goal, GOAL_STATUS.CANCELLED, /* @__PURE__ */ new Date());
    res.status(import_http_status24.default.OK).send({ message: constants_default.SUCCESS, goal });
  } catch (error) {
    return next(new AppError(error.message || "Failed to cancel goal.", import_http_status24.default.INTERNAL_SERVER_ERROR));
  }
};
var GetFamilyGoalsOverview = async (req, res, next) => {
  try {
    let { clientId } = req.user;
    let investors = await getInvestorProfilesByClientId(clientId);
    let investorIds = investors.map((val) => val._id);
    let allGoals = [];
    for (const invId of investorIds) {
      const goals = await getActiveGoalsByInvestorId(String(invId));
      allGoals.push(...goals);
    }
    let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds(investorIds.map(String));
    let schemeReports = await getSchemeWiseReportsByMFInvestmentAccountIds(investmountAccounts.map((val) => String(val._id)));
    let totalGoals = allGoals.length;
    let totalTarget = allGoals.reduce((acc, goal) => acc + goal.targetAmount, 0);
    let totalInvested = allGoals.reduce((acc, goal) => acc + (goal.currentAmount || 0), 0);
    let orders = await getOrdersLinkedWithGoals(allGoals.map((g) => String(g._id)));
    let fundInvestments = {};
    for (let order of orders) {
      if (order.status === "successful" || order.status === "confirmed" || !!order.transactionPlanStatus) {
        let item = order.items?.[0];
        if (item && item.fundId) {
          let fundId = String(item.fundId?._id || item.fundId);
          let amount = parseFloat(String(item.amount || order.totalAmount || 0));
          fundInvestments[fundId] = (fundInvestments[fundId] || 0) + amount;
        }
      }
    }
    let fundIds = Object.keys(fundInvestments);
    let funds = await getFundsByIds(fundIds);
    let isinToFundInvested = {};
    for (let fund of funds) {
      if (fund.isin) {
        let _fI = fundInvestments[String(fund?._id)] ?? 0;
        isinToFundInvested[fund.isin] = (isinToFundInvested[fund.isin] || 0) + _fI;
      }
    }
    let totalCurrentValue = 0;
    let weightedReturnsSum = 0;
    for (let report of schemeReports) {
      for (let schemeRet of report.schemeWiseReturns) {
        if (schemeRet.isin && isinToFundInvested[schemeRet.isin]) {
          let returnPercent = schemeRet.absoluteReturn || 0;
          let amountInGoal = isinToFundInvested[schemeRet.isin] ?? 0;
          let cvForGoal = amountInGoal * (1 + returnPercent / 100);
          totalCurrentValue += cvForGoal;
          weightedReturnsSum += returnPercent * amountInGoal;
        }
      }
    }
    if (totalCurrentValue === 0 && totalInvested > 0) {
      totalCurrentValue = totalInvested;
    }
    let yoyChange = totalInvested > 0 ? weightedReturnsSum / totalInvested : 0;
    res.status(import_http_status24.default.OK).send({
      message: constants_default.SUCCESS,
      overview: {
        totalGoals,
        totalTargetAmount: totalTarget,
        totalInvested,
        totalCurrentValue,
        yoyChangePercent: yoyChange
      }
    });
  } catch (e) {
    next(new AppError(e.message, import_http_status24.default.INTERNAL_SERVER_ERROR));
  }
};
var GetInvestorsWithGoalsSummary = async (req, res, next) => {
  try {
    let { clientId } = req.user;
    let investors = await getInvestorProfilesByClientId(clientId);
    let investorSummary = [];
    for (let investor of investors) {
      let invId = String(investor._id);
      const goals = await getActiveGoalsByInvestorId(invId);
      let totalGoals = goals.length;
      let totalTarget = goals.reduce((acc, goal) => acc + goal.targetAmount, 0);
      let totalInvested = goals.reduce((acc, goal) => acc + (goal.currentAmount || 0), 0);
      let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds([invId]);
      let schemeReports = await getSchemeWiseReportsByMFInvestmentAccountIds(investmountAccounts.map((val) => String(val._id)));
      let orders = await getOrdersLinkedWithGoals(goals.map((g) => String(g._id)));
      let fundInvestments = {};
      for (let order of orders) {
        if (order.status === ORDER_STATUS.SUCCESSFUL || order.status === ORDER_STATUS.CONFIRMED || !!order.transactionPlanStatus) {
          let item = order.items?.[0];
          if (item && item.fundId) {
            let fundId = String(item.fundId?._id || item.fundId);
            let amount = parseFloat(String(item.amount || order.totalAmount || 0));
            fundInvestments[fundId] = (fundInvestments[fundId] || 0) + amount;
          }
        }
      }
      let fundIds = Object.keys(fundInvestments);
      let funds = await getFundsByIds(fundIds);
      let isinToFundInvested = {};
      for (let fund of funds) {
        if (fund.isin) {
          let _fI = fundInvestments[String(fund?._id)] ?? 0;
          isinToFundInvested[fund.isin] = (isinToFundInvested[fund.isin] || 0) + _fI;
        }
      }
      let totalCurrentValue = 0;
      for (let report of schemeReports) {
        for (let schemeRet of report.schemeWiseReturns) {
          if (schemeRet.isin && isinToFundInvested[schemeRet.isin]) {
            let returnPercent = schemeRet.absoluteReturn || 0;
            let amountInGoal = isinToFundInvested[schemeRet.isin] || 0;
            let cvForGoal = amountInGoal * (1 + returnPercent / 100);
            totalCurrentValue += cvForGoal;
          }
        }
      }
      if (totalCurrentValue === 0 && totalInvested > 0) {
        totalCurrentValue = totalInvested;
      }
      let progress = totalTarget > 0 ? totalCurrentValue / totalTarget * 100 : 0;
      if (progress > 100) progress = 100;
      let insight = totalGoals > 0 ? `Active along ${totalGoals} goal${totalGoals > 1 ? "s" : ""}.` : "No active goals.";
      investorSummary.push({
        investorId: invId,
        name: investor.name,
        profileImage: investor.userInfo?.profileImage?.storageKey,
        totalGoals,
        totalInvested,
        totalCurrentValue,
        progress,
        insight
      });
    }
    res.status(import_http_status24.default.OK).send({
      message: constants_default.SUCCESS,
      investors: investorSummary
    });
  } catch (e) {
    next(new AppError(e.message, import_http_status24.default.INTERNAL_SERVER_ERROR));
  }
};

// src/router/goals.ts
var WITH_TOKEN9 = (router) => {
  router.post("/goals/create", CatchAsync(CreateGoal));
  router.get("/goals/get/:investorid", CatchAsync(GetGoals));
  router.get("/goals/get-achieved/:investorid", CatchAsync(GetAchievedGoals));
  router.get("/goals/getbyid/:goalid", CatchAsync(GetGoalById));
  router.patch("/goals/update-orders/:goalid", CatchAsync(UpdateGoalOrders));
  router.patch("/goals/update-target-date/:goalid", CatchAsync(UpdateGoalTargetDate));
  router.patch("/goals/cancel/:goalid", CatchAsync(CancelGoal));
  router.get("/goals/get-total-goals/:investorid", CatchAsync(GetTotalGoalsForInvestor));
  router.get("/goals/overview", CatchAsync(GetFamilyGoalsOverview));
  router.get("/goals/summary", CatchAsync(GetInvestorsWithGoalsSummary));
};
var goals_default = { WITH_TOKEN: WITH_TOKEN9 };

// src/controller/memory.ts
var import_http_status25 = __toESM(require("http-status"));
var import_nanoid4 = require("nanoid");

// src/models/memory.ts
var import_mongoose_paginate_v211 = __toESM(require("mongoose-paginate-v2"));
var mongoose24 = db_default.getInstance();
var ObjectId9 = mongoose24.Schema.Types.ObjectId;
var MemorySchema = new mongoose24.Schema({
  userId: { type: ObjectId9, ref: constants_default.RELATIONAL_DB_NAMES.USERS, required: true, index: true },
  investorId: { type: ObjectId9, ref: constants_default.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, required: true, index: true },
  goalId: { type: ObjectId9, ref: constants_default.RELATIONAL_DB_NAMES.GOALS, index: true },
  title: { type: String, required: true },
  description: { type: String },
  attachments: [{ type: ObjectId9, ref: constants_default.RELATIONAL_DB_NAMES.MEDIA }],
  memoryDate: { type: Date, default: Date.now, index: true }
}, { timestamps: true });
MemorySchema.plugin(import_mongoose_paginate_v211.default);
var MemoryModal = mongoose24.model(constants_default.RELATIONAL_DB_NAMES.MEMORIES, MemorySchema);
var createMemory = async (memory) => {
  return await MemoryModal.create(memory);
};
var getMemoriesByInvestorId = async (investorId) => {
  const investorIdObj = db_default.getObjectId(investorId);
  return await MemoryModal.find({ investorId: investorIdObj }).populate("attachments").sort({ memoryDate: -1 });
};
var getMemoriesByGoalId = async (goalId) => {
  const goalIdObj = db_default.getObjectId(goalId);
  return await MemoryModal.find({ goalId: goalIdObj }).populate("attachments").sort({ memoryDate: -1 });
};
var getMemoryCount = async (investorIds) => {
  return await MemoryModal.countDocuments({ investorId: { $in: investorIds } });
};
var getRecentMemories = async (investorIds) => {
  return await MemoryModal.find({ investorId: { $in: investorIds } }).populate("attachments").populate("goalId").sort({ memoryDate: -1 }).limit(2);
};

// src/controller/memory.ts
var RequestUploadUrl = async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const { investorId, fileType, fileName } = req.body;
    if (!investorId || !fileType) {
      throw new AppError("investorId and fileType are required", import_http_status25.default.BAD_REQUEST);
    }
    const profile = await getProfileById(investorId);
    if (!profile) {
      throw new AppError("Investor profile not found", import_http_status25.default.NOT_FOUND);
    }
    const extension = fileName ? fileName.split(".").pop() : "jpg";
    const storageKey = `memories/${investorId}/${(0, import_nanoid4.nanoid)()}.${extension}`;
    const presignedUrl = await getPresignedUploadUrl(storageKey, fileType);
    const media = await createMedia({
      storageKey,
      mediaType: fileType.split("/")[0].toUpperCase(),
      // IMAGE, VIDEO, etc
      mimeType: fileType,
      userId,
      status: MEDIA_STATUS.PENDING
    });
    res.status(import_http_status25.default.OK).send({
      message: constants_default.SUCCESS,
      data: {
        presignedUrl,
        mediaId: media._id,
        storageKey
      }
    });
  } catch (error) {
    next(error);
  }
};
var ConfirmUpload = async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const { memoryId, mediaId, investorId, goalId, title, description, memoryDate } = req.body;
    if (!mediaId || !investorId || !title) {
      throw new AppError("mediaId, investorId and title are required", import_http_status25.default.BAD_REQUEST);
    }
    await updateMediaStatus(mediaId, MEDIA_STATUS.READY);
    const memory = await createMemory({
      userId,
      investorId,
      goalId,
      title,
      description,
      attachments: [mediaId],
      memoryDate: memoryDate || /* @__PURE__ */ new Date()
    });
    res.status(import_http_status25.default.CREATED).send({
      message: constants_default.SUCCESS,
      data: memory
    });
  } catch (error) {
    next(error);
  }
};
var GetTimeline = async (req, res, next) => {
  try {
    const { investorId } = req.params;
    if (!investorId) {
      throw new AppError("investorId is required", import_http_status25.default.BAD_REQUEST);
    }
    const memories = await getMemoriesByInvestorId(investorId);
    const orders = await ordermaster_default.find({
      investorId,
      status: ORDER_STATUS.SUCCESSFUL
    }).populate("items.fundId").sort({ placedAt: -1 });
    const timeline = [
      ...memories.map((m) => ({
        id: m._id,
        type: "MEMORY",
        title: m.title,
        description: m.description,
        date: m.memoryDate,
        attachments: m.attachments,
        goalId: m.goalId
      })),
      ...orders.map((o) => ({
        id: o._id,
        type: "MILESTONE",
        title: `Investment in ${o.items?.[0]?.fundId?.schemeName || "Mutual Fund"}`,
        description: `\u20B9${o.totalAmount} invested`,
        date: o.placedAt,
        goalId: o.goalId
      }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    res.status(import_http_status25.default.OK).send({
      message: constants_default.SUCCESS,
      data: timeline
    });
  } catch (error) {
    next(error);
  }
};
var GetGoalTimeline = async (req, res, next) => {
  try {
    const { goalId } = req.params;
    if (!goalId) {
      throw new AppError("goalId is required", import_http_status25.default.BAD_REQUEST);
    }
    const memories = await getMemoriesByGoalId(goalId);
    const orders = await ordermaster_default.find({
      goalId,
      status: ORDER_STATUS.SUCCESSFUL
    }).populate("items.fundId").sort({ placedAt: -1 });
    const timeline = [
      ...memories.map((m) => ({
        id: m._id,
        type: "MEMORY",
        title: m.title,
        description: m.description,
        date: m.memoryDate,
        attachments: m.attachments,
        goalId: m.goalId
      })),
      ...orders.map((o) => ({
        id: o._id,
        type: "MILESTONE",
        title: `Investment in ${o.items?.[0]?.fundId?.schemeName || "Mutual Fund"}`,
        description: `\u20B9${o.totalAmount} invested`,
        date: o.placedAt,
        goalId: o.goalId
      }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    res.status(import_http_status25.default.OK).send({
      message: constants_default.SUCCESS,
      data: timeline
    });
  } catch (error) {
    next(error);
  }
};
var GetOverview = async (req, res, next) => {
  try {
    let { clientId } = req.user;
    let investors = await getInvestorProfilesByClientId(clientId);
    const investorIds = investors.map((p) => String(p._id));
    const totalMemories = await getMemoryCount(investorIds);
    res.status(import_http_status25.default.OK).send({
      message: constants_default.SUCCESS,
      data: {
        totalMilestones: totalMemories,
        description: "Your wealth is more than numbers. It's the moments you've built together."
      }
    });
  } catch (error) {
    next(error);
  }
};
var GetSummary = async (req, res, next) => {
  try {
    let { clientId } = req.user;
    let investors = await getInvestorProfilesByClientId(clientId);
    const investorIds = investors.map((p) => String(p._id));
    const result = [];
    let recentMemories = await getRecentMemories(investorIds);
    for (const profile of investors) {
      const mems = recentMemories.filter((val) => String(val.investorId) === String(profile._id));
      let profileImage = profile.userInfo && profile.userInfo.profileImage?.storageKey;
      const role = profile.userType === constants_default.RELATIONAL_DB_NAMES.USERS ? "HEAD OF FAMILY" : "CO-INVESTOR";
      const totalCount = await getMemoryCount([String(profile._id)]);
      result.push({
        investorId: profile._id,
        name: profile.name,
        role,
        profileImage,
        memoryCount: totalCount,
        memories: mems.map((m) => ({
          id: m._id,
          title: m.title,
          description: m.description,
          date: m.memoryDate,
          image: m.attachments?.[0]?.storageKey,
          goalName: m.goalId ? m.goalId.title : void 0
        }))
      });
    }
    res.status(import_http_status25.default.OK).send({ message: constants_default.SUCCESS, data: result });
  } catch (error) {
    next(error);
  }
};

// src/router/memory.ts
var WITH_TOKEN10 = (router) => {
  router.post("/memories/request-upload", RequestUploadUrl);
  router.post("/memories/confirm-upload", ConfirmUpload);
  router.get("/memories/timeline/:investorId", GetTimeline);
  router.get("/memories/goal-timeline/:goalId", GetGoalTimeline);
  router.get("/memories/overview", GetOverview);
  router.get("/memories/summary", GetSummary);
};
var memory_default = { WITH_TOKEN: WITH_TOKEN10 };

// src/controller/email-master.ts
var import_http_status26 = __toESM(require("http-status"));
var CreateEmail = async (req, res, next) => {
  try {
    const { investorProfileId, email } = req.body;
    if (!investorProfileId || !email) {
      throw new AppError("investorProfileId and email are required", import_http_status26.default.BAD_REQUEST);
    }
    let investor = await getProfileById(investorProfileId);
    let emailObj = await InitializeEmailMaster(investor?.investorProfileId, investorProfileId, email);
    res.status(import_http_status26.default.OK).send({ message: constants_default.SUCCESS, email: emailObj });
  } catch (error) {
    next(error);
  }
};
var DeleteEmail = async (req, res, next) => {
  try {
    const emailId = req.params.emailId;
    const { investorProfileId } = req.body;
    if (!emailId || !investorProfileId) {
      throw new AppError("emailId and investorProfileId are required", import_http_status26.default.BAD_REQUEST);
    }
    const email = await getEmailMasterById(emailId);
    if (email?.isPrimary) {
      throw new AppError("Cannot delete primary email. Please set another email as primary first.", import_http_status26.default.BAD_REQUEST);
    }
    await deleteEmailById(emailId);
    await SyncFolioDefaults(investorProfileId);
    res.status(import_http_status26.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};
var SetPrimaryEmail = async (req, res, next) => {
  try {
    const emailId = req.params.emailId;
    const { investorProfileId } = req.body;
    if (!emailId || !investorProfileId) {
      throw new AppError("emailId and investorProfileId are required", import_http_status26.default.BAD_REQUEST);
    }
    await setPrimaryEmailById(investorProfileId, emailId);
    await SyncFolioDefaults(investorProfileId);
    res.status(import_http_status26.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};

// src/controller/phone-master.ts
var import_http_status27 = __toESM(require("http-status"));
var CreatePhone = async (req, res, next) => {
  try {
    const { investorProfileId, mobileNumber } = req.body;
    if (!investorProfileId || !mobileNumber) {
      throw new AppError("investorProfileId and mobileNumber are required", import_http_status27.default.BAD_REQUEST);
    }
    let investor = await getProfileById(investorProfileId);
    let phone = await InitializePhoneNumberMaster(investor?.investorProfileId, investorProfileId, mobileNumber);
    res.status(import_http_status27.default.OK).send({ message: constants_default.SUCCESS, phone });
  } catch (error) {
    next(error);
  }
};
var DeletePhone = async (req, res, next) => {
  try {
    const phoneId = req.params.phoneId;
    const { investorProfileId } = req.body;
    if (!phoneId || !investorProfileId) {
      throw new AppError("phoneId and investorProfileId are required", import_http_status27.default.BAD_REQUEST);
    }
    const phone = await getPhoneNumberMasterById(phoneId);
    if (phone?.isPrimary) {
      throw new AppError("Cannot delete primary phone number. Please set another phone number as primary first.", import_http_status27.default.BAD_REQUEST);
    }
    await deletePhoneById(phoneId);
    await SyncFolioDefaults(investorProfileId);
    res.status(import_http_status27.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};
var SetPrimaryPhone = async (req, res, next) => {
  try {
    const phoneId = req.params.phoneId;
    const { investorProfileId } = req.body;
    if (!phoneId || !investorProfileId) {
      throw new AppError("phoneId and investorProfileId are required", import_http_status27.default.BAD_REQUEST);
    }
    await setPrimaryPhoneById(investorProfileId, phoneId);
    await SyncFolioDefaults(investorProfileId);
    res.status(import_http_status27.default.OK).send({ message: constants_default.SUCCESS });
  } catch (error) {
    next(error);
  }
};

// src/router/contacts.ts
var WITH_TOKEN11 = (router) => {
  router.post("/create/email", CatchAsync(CreateEmail));
  router.patch("/update/email/primary/:emailId", CatchAsync(SetPrimaryEmail));
  router.delete("/delete/email/:emailId", CatchAsync(DeleteEmail));
  router.post("/create/phone", CatchAsync(CreatePhone));
  router.patch("/update/phone/primary/:phoneId", CatchAsync(SetPrimaryPhone));
  router.delete("/delete/phone/:phoneId", CatchAsync(DeletePhone));
};
var contacts_default = { WITH_TOKEN: WITH_TOKEN11 };

// src/router/index.ts
var WITH_TOKEN12 = (JWTpassportInstance2) => {
  const router = import_express.default.Router();
  router.use(passport_default.JWTpassport(JWTpassportInstance2));
  users_default2(router);
  preverification_default.WITH_TOKEN(router);
  mutual_funds_default.WITH_TOKEN(router);
  investor_default.WITH_TOKEN(router);
  bank_accounts_default.WITH_TOKEN(router);
  holdings_default.WITH_TOKEN(router);
  transactions_default.WITH_TOKEN(router);
  mandate_default.WITH_TOKEN(router);
  address_default.WITH_TOKEN(router);
  goals_default.WITH_TOKEN(router);
  memory_default.WITH_TOKEN(router);
  contacts_default.WITH_TOKEN(router);
  return router;
};
var WITH_OUT_TOKEN = () => {
  const router = import_express.default.Router();
  authorisation_default.WITHOUT_TOEKN(router);
  master_data_default.WITHOUT_TOKEN(router);
  return router;
};
var router_default = { WITH_TOKEN: WITH_TOKEN12, WITH_OUT_TOKEN };

// src/app.ts
var import_morgan = __toESM(require("morgan"));
var import_passport3 = __toESM(require("passport"));

// src/webhooks/index.ts
var import_express2 = __toESM(require("express"));

// src/webhooks/mandate.ts
var import_http_status28 = __toESM(require("http-status"));

// src/models/webhooksevent.ts
var import_mongoose_paginate_v212 = __toESM(require("mongoose-paginate-v2"));
var mongoose25 = db_default.getInstance();
var WebhooksEventSchema = new mongoose25.Schema({
  webhooksMasterId: { type: String },
  type: { type: String, required: true },
  eventTime: { type: Date, required: true },
  eventData: {
    status: { type: String, required: true },
    id: { type: String, required: true }
  }
}, { timestamps: true });
WebhooksEventSchema.plugin(import_mongoose_paginate_v212.default);
var WebhooksEventModel = mongoose25.model(constants_default.RELATIONAL_DB_NAMES.WEBHOOKS_EVENTS, WebhooksEventSchema);
var createWebhooksEvent = async (obj) => {
  const event = await WebhooksEventModel.create(obj);
  return event;
};
var getEventByMasterId = (id) => {
  return WebhooksEventModel.findOne({ webhooksMasterId: id }).lean();
};

// src/webhooks/mandate.ts
var MANDATE_EVENTS = {
  MANDATE_CREATED: "mandate.created",
  MANDATE_RECEIVED: "mandate.received",
  MANDATE_SUBMITTED: "mandate.submitted",
  MANDATE_APPROVED: "mandate.approved",
  MANDATE_REJECTED: "mandate.rejected",
  MANDATE_CANCELLED: "mandate.cancelled"
};
var MANDE_EVENTS_URL = [
  { event: MANDATE_EVENTS.MANDATE_APPROVED, url: fintech_primitives_default.WEBHOOKS_URLS.MANDATE },
  { event: MANDATE_EVENTS.MANDATE_REJECTED, url: fintech_primitives_default.WEBHOOKS_URLS.MANDATE },
  { event: MANDATE_EVENTS.MANDATE_CANCELLED, url: fintech_primitives_default.WEBHOOKS_URLS.MANDATE }
];
var handleMandateApproved = async (mandateId) => {
  console.log("Handling mandate approved event for mandate ID:", mandateId);
  await updateMandateActive(mandateId);
};
var handleMandateRejected = async (mandateId) => {
  console.log("Handling mandate rejected event for mandate ID:", mandateId);
};
var HandleWebhookEventMandate = async (req, res, next) => {
  let { type, id, data, time } = req.body;
  if (!type || !id || !data) {
    next(new AppError("Invalid webhook payload", import_http_status28.default.BAD_REQUEST));
    return;
  }
  try {
    let existingEvent = await getEventByMasterId(id);
    if (existingEvent) {
      next(new AppError("Event already processed", import_http_status28.default.BAD_REQUEST));
      return;
    }
    await createWebhooksEvent({
      webhooksMasterId: id,
      type,
      eventTime: time,
      eventData: {
        id: data?.object?.id || "",
        status: data?.object?.mandate_status || ""
      }
    });
    let mandate = await getMandateByReferenceId(data?.object?.mandate_ref);
    switch (type) {
      case MANDATE_EVENTS.MANDATE_APPROVED:
        await handleMandateApproved(String(mandate?._id));
        break;
      case MANDATE_EVENTS.MANDATE_REJECTED:
        await handleMandateRejected(String(mandate?._id));
        break;
    }
    console.log("Received Mandate Webhook:", type, id, data);
  } catch (err) {
    console.log(err);
    next(new AppError("Failed to handle mandate webhook", import_http_status28.default.BAD_REQUEST));
  }
};

// src/webhooks/purchases.ts
var import_http_status29 = __toESM(require("http-status"));
var PURCHASE_EVENTS = {
  MF_PURCHASE_CREATED: "mf_purchase.created",
  MF_PURCHASE_CONFIRMED: "mf_purchase.confirmed",
  MF_PURCHASE_SUBMITTED: "mf_purchase.submitted",
  MF_PURCHASE_SUCCESSFUL: "mf_purchase.successful",
  MF_PURCHASE_FAILED: "mf_purchase.failed",
  MF_PURCHASE_CANCELLED: "mf_purchase.cancelled",
  MF_PURCHASE_REVERSED: "mf_purchase.reversed",
  MF_PURCHASE_REVIEW_COMPLETED: "mf_purchase.review_completed"
};
var PURCHASE_EVENTS_URL = [
  { event: PURCHASE_EVENTS.MF_PURCHASE_SUBMITTED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE },
  { event: PURCHASE_EVENTS.MF_PURCHASE_SUCCESSFUL, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE },
  { event: PURCHASE_EVENTS.MF_PURCHASE_CONFIRMED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE },
  { event: PURCHASE_EVENTS.MF_PURCHASE_REVIEW_COMPLETED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE },
  { event: PURCHASE_EVENTS.MF_PURCHASE_CANCELLED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE },
  { event: PURCHASE_EVENTS.MF_PURCHASE_REVERSED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE },
  { event: PURCHASE_EVENTS.MF_PURCHASE_FAILED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE }
];
var handlePurchaseUpdate = async (purchaseId, purchaseObj) => {
  let status = purchaseObj?.state || "";
  let updateObj = { status };
  let transaction = await getTransactionByMfPurchaseReferenceId(purchaseId);
  let folioNumber = purchaseObj?.folio_number;
  let isin = purchaseObj?.scheme;
  let amount = purchaseObj?.amount;
  if (transaction) {
    if (status === ORDER_STATUS.FAILED) {
      updateObj.errorCode = purchaseObj?.failure_code || "Unknown error";
      await updateTransactionById(String(transaction?._id), { status: TRANSACTION_STATUS.FAILED });
    } else if (status === ORDER_STATUS.SUCCESSFUL) {
      let fund = await getFundByISIN(isin);
      let order = await getOrderById(String(transaction.orderId));
      if (order?.isLinkedToGoal) {
        await increaseGoalCurrentAmount(String(order?.goalId), Number(transaction.amount));
      } else if (order?.isSIPPlanOrder) {
        let plan = await getOrderById(String(order?.sipPlanOrderId));
        if (plan?.isLinkedToGoal) {
          await increaseGoalCurrentAmount(String(plan?.goalId), Number(transaction.amount));
        }
      }
      await addToHolding(String(transaction.investorId), String(transaction.fundId), Number(transaction.amount), 0);
      await updateHoldingsFolio(String(fund?._id), String(transaction?.investorId), folioNumber, amount);
      await updateTransactionById(String(transaction?._id), { folioNumber });
    }
    if (purchaseObj?.consent?.email) {
      updateObj.isConsentUpdated = true;
    }
    await updateOrderById(String(transaction.orderId), updateObj);
  }
};
var HandleWebhookEventPurchases = async (req, res, next) => {
  let { type, id, data, time } = req.body;
  if (!type || !id || !data) {
    next(new AppError("Invalid webhook payload", import_http_status29.default.BAD_REQUEST));
    return;
  }
  try {
    let existingEvent = await getEventByMasterId(id);
    if (existingEvent) {
      next(new AppError("Event already processed", import_http_status29.default.BAD_REQUEST));
      return;
    }
    let purchaseObject = data?.object || {};
    let purchaseId = purchaseObject?.id || "";
    let purchaseStatus = purchaseObject?.state || "";
    await createWebhooksEvent({
      webhooksMasterId: id,
      type,
      eventTime: time,
      eventData: {
        id: purchaseId,
        status: purchaseStatus
      }
    });
    console.log("PURCHASE EVENT", purchaseObject);
    switch (type) {
      case PURCHASE_EVENTS.MF_PURCHASE_REVIEW_COMPLETED:
        await handlePurchaseUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_EVENTS.MF_PURCHASE_CREATED:
        await handlePurchaseUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_EVENTS.MF_PURCHASE_SUBMITTED:
        await handlePurchaseUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_EVENTS.MF_PURCHASE_CONFIRMED:
        await handlePurchaseUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_EVENTS.MF_PURCHASE_FAILED:
        await handlePurchaseUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_EVENTS.MF_PURCHASE_SUCCESSFUL:
        console.log("################Purchase Success#############");
        await handlePurchaseUpdate(purchaseId, purchaseObject);
        break;
    }
  } catch (err) {
    console.log(err);
    next(new AppError("Failed to handle purchase webhook", import_http_status29.default.BAD_REQUEST));
  }
};

// src/webhooks/payment.ts
var import_http_status30 = __toESM(require("http-status"));
var PAYMENT_EVENTS = {
  PAYMENT_PENDING: "payment.pending",
  PAYMENT_SUBMITTED: "payment.submitted",
  PAYMENT_SUCCESS: "payment.success",
  PAYMENT_FAILED: "payment.failed",
  PAYMENT_REJECTED: "payment.rejected",
  PAYMENT_INITIATED: "payment.initiated",
  PAYMENT_APPROVED: "payment.approved"
};
var PAYMENT_EVENTS_URL = [
  { event: PAYMENT_EVENTS.PAYMENT_PENDING, url: fintech_primitives_default.WEBHOOKS_URLS.PAYMENT },
  { event: PAYMENT_EVENTS.PAYMENT_SUBMITTED, url: fintech_primitives_default.WEBHOOKS_URLS.PAYMENT },
  { event: PAYMENT_EVENTS.PAYMENT_SUCCESS, url: fintech_primitives_default.WEBHOOKS_URLS.PAYMENT },
  { event: PAYMENT_EVENTS.PAYMENT_FAILED, url: fintech_primitives_default.WEBHOOKS_URLS.PAYMENT },
  { event: PAYMENT_EVENTS.PAYMENT_REJECTED, url: fintech_primitives_default.WEBHOOKS_URLS.PAYMENT },
  { event: PAYMENT_EVENTS.PAYMENT_INITIATED, url: fintech_primitives_default.WEBHOOKS_URLS.PAYMENT },
  { event: PAYMENT_EVENTS.PAYMENT_APPROVED, url: fintech_primitives_default.WEBHOOKS_URLS.PAYMENT }
];
var handlePaymentUpdate = async (paymentId, object) => {
  let status = object.status.toLowerCase();
  let updateObj = { status };
  let payment = await getPaymentByMasterId(paymentId);
  console.log(object);
  if (payment) {
    if (status === PAYMENT_STATUS.FAILED) {
      updateObj.errorReason = object.failed_reason || "Payment failed";
    }
    await updatePayment(String(payment?._id), updateObj);
  }
};
var HandleWebhookEventPayment = async (req, res, next) => {
  let { type, id, data, time } = req.body;
  if (!type || !id || !data) {
    next(new AppError("Invalid webhook payload", import_http_status30.default.BAD_REQUEST));
    return;
  }
  try {
    let existingEvent = await getEventByMasterId(id);
    if (existingEvent) {
      next(new AppError("Event already processed", import_http_status30.default.BAD_REQUEST));
      return;
    }
    let paymentObject = data?.object || {};
    let purchaseId = paymentObject?.id || "";
    let purchaseStatus = paymentObject?.status?.toLowerCase() || "";
    await createWebhooksEvent({
      webhooksMasterId: id,
      type,
      eventTime: time,
      eventData: {
        id: purchaseId,
        status: purchaseStatus
      }
    });
    switch (type) {
      case PAYMENT_EVENTS.PAYMENT_APPROVED:
        await handlePaymentUpdate(purchaseId, paymentObject);
        break;
      case PAYMENT_EVENTS.PAYMENT_PENDING:
        await handlePaymentUpdate(purchaseId, paymentObject);
        break;
      case PAYMENT_EVENTS.PAYMENT_SUBMITTED:
        await handlePaymentUpdate(purchaseId, paymentObject);
        break;
      case PAYMENT_EVENTS.PAYMENT_SUCCESS:
        await handlePaymentUpdate(purchaseId, paymentObject);
        break;
    }
  } catch (err) {
    console.log(err);
    next(new AppError("Failed to handle purchase webhook", import_http_status30.default.BAD_REQUEST));
  }
};

// src/webhooks/redemptions.ts
var import_http_status31 = __toESM(require("http-status"));
var REDEMPTION_EVENTS = {
  MF_REDEMPTION_CREATED: "mf_redemption.created",
  MF_REDEMPTION_CONFIRMED: "mf_redemption.confirmed",
  MF_REDEMPTION_SUBMITTED: "mf_redemption.submitted",
  MF_REDEMPTION_SUCCESSFUL: "mf_redemption.successful",
  MF_REDEMPTION_FAILED: "mf_redemption.failed",
  MF_REDEMPTION_CANCELLED: "mf_redemption.cancelled",
  MF_REDEMPTION_REVERSED: "mf_redemption.reversed"
};
var REDEMPTION_EVENTS_URL = [
  { event: REDEMPTION_EVENTS.MF_REDEMPTION_SUBMITTED, url: fintech_primitives_default.WEBHOOKS_URLS.REDEMPTION },
  { event: REDEMPTION_EVENTS.MF_REDEMPTION_CONFIRMED, url: fintech_primitives_default.WEBHOOKS_URLS.REDEMPTION },
  { event: REDEMPTION_EVENTS.MF_REDEMPTION_CREATED, url: fintech_primitives_default.WEBHOOKS_URLS.REDEMPTION },
  { event: REDEMPTION_EVENTS.MF_REDEMPTION_CANCELLED, url: fintech_primitives_default.WEBHOOKS_URLS.REDEMPTION },
  { event: REDEMPTION_EVENTS.MF_REDEMPTION_REVERSED, url: fintech_primitives_default.WEBHOOKS_URLS.REDEMPTION },
  { event: REDEMPTION_EVENTS.MF_REDEMPTION_FAILED, url: fintech_primitives_default.WEBHOOKS_URLS.REDEMPTION },
  { event: REDEMPTION_EVENTS.MF_REDEMPTION_SUCCESSFUL, url: fintech_primitives_default.WEBHOOKS_URLS.REDEMPTION }
];
var handleRedemptionUpdate = async (redemptionId, redemptionObj) => {
  let status = redemptionObj?.state || "";
  let updateObj = { status };
  let transaction = await getTransactionByMfRedemptionReferenceId(redemptionId);
  if (transaction) {
    await removeFromHolding(String(transaction.investorId), String(transaction.fundId), Number(transaction.amount), 0);
    await updateTransactionById(String(transaction._id), { status: TRANSACTION_STATUS.SUCCESS });
    await updateOrderById(String(transaction.orderId), updateObj);
  }
};
var HandleWebhookEventRedemption = async (req, res, next) => {
  let { type, id, data, time } = req.body;
  if (!type || !id || !data) {
    next(new AppError("Invalid webhook payload", import_http_status31.default.BAD_REQUEST));
    return;
  }
  try {
    let existingEvent = await getEventByMasterId(id);
    if (existingEvent) {
      next(new AppError("Event already processed", import_http_status31.default.BAD_REQUEST));
      return;
    }
    let redemptionObject = data?.object || {};
    let redemptionId = redemptionObject?.id || "";
    let redemptionStatus = redemptionObject?.state || "";
    await createWebhooksEvent({
      webhooksMasterId: id,
      type,
      eventTime: time,
      eventData: {
        id: redemptionId,
        status: redemptionStatus
      }
    });
    console.log("PURCHASE EVENT", redemptionObject);
    switch (type) {
      case REDEMPTION_EVENTS.MF_REDEMPTION_SUBMITTED:
        await handleRedemptionUpdate(redemptionId, redemptionObject);
        break;
      case REDEMPTION_EVENTS.MF_REDEMPTION_CREATED:
        await handleRedemptionUpdate(redemptionId, redemptionObject);
        break;
      case REDEMPTION_EVENTS.MF_REDEMPTION_CONFIRMED:
        await handleRedemptionUpdate(redemptionId, redemptionObject);
        break;
      case REDEMPTION_EVENTS.MF_REDEMPTION_SUCCESSFUL:
        await handleRedemptionUpdate(redemptionId, redemptionObject);
        break;
      case REDEMPTION_EVENTS.MF_REDEMPTION_FAILED:
        await handleRedemptionUpdate(redemptionId, redemptionObject);
        break;
      case REDEMPTION_EVENTS.MF_REDEMPTION_REVERSED:
        await handleRedemptionUpdate(redemptionId, redemptionObject);
        break;
    }
  } catch (err) {
    console.log(err);
    next(new AppError("Failed to handle purchase webhook", import_http_status31.default.BAD_REQUEST));
  }
};

// src/webhooks/purchaseplan.ts
var import_http_status32 = __toESM(require("http-status"));
var PURCHASE_PLAN_EVENTS = {
  MF_PURCHASE_PLAN_CREATED: "mf_purchase_plan.created",
  MF_PURCHASE_PLAN_ACTIVATED: "mf_purchase_plan.activated",
  MF_PURCHASE_PLAN_CANCELLED: "mf_purchase_plan.cancelled",
  MF_PURCHASE_PLAN_FAILED: "mf_purchase_plan.failed",
  MF_PURCHASE_PLAN_COMPLETED: "mf_purchase_plan.completed",
  MF_PURCHASE_PLAN_SUBMITTED: "mf_purchase_plan.submitted",
  MF_PURCHASE_PLAN_CONFIRMED: "mf_purchase_plan.confirmed",
  MF_PURCHASE_PLAN_REVIEW_COMPLETED: "mf_purchase_plan.review_completed"
};
var PURCHASE_PLAN_EVENTS_URL = [
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CREATED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN },
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_ACTIVATED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN },
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CANCELLED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN },
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_FAILED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN },
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_COMPLETED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN },
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_SUBMITTED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN },
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CONFIRMED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN },
  { event: PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_REVIEW_COMPLETED, url: fintech_primitives_default.WEBHOOKS_URLS.PURCHASE_PLAN }
];
var handlePurchasePlanUpdate = async (purchasePlanId, purchasePlanObj) => {
  let transactionPlanStatus = purchasePlanObj?.state || "";
  let updateObj = { transactionPlanStatus };
  if (transactionPlanStatus === TRANSACTION_PLAN_STATUS.ACTIVE) {
    updateObj["sipDetails.isActive"] = true;
    updateObj["sipDetails.activationDate"] = purchasePlanObj?.activated_at;
    updateObj["sipDetails.nextInstallmentDate"] = purchasePlanObj?.next_installment_date;
    updateObj["sipDetails.startDate"] = purchasePlanObj?.start_date;
    updateObj["sipDetails.endDate"] = purchasePlanObj?.end_date;
  }
  await updateOrderByMfPurchasePlanId(purchasePlanId, updateObj);
};
var HandleWebhookEventPurchasePlan = async (req, res, next) => {
  let { type, id, data, time } = req.body;
  if (!type || !id || !data) {
    next(new AppError("Invalid webhook payload", import_http_status32.default.BAD_REQUEST));
    return;
  }
  try {
    let existingEvent = await getEventByMasterId(id);
    if (existingEvent) {
      next(new AppError("Event already processed", import_http_status32.default.BAD_REQUEST));
      return;
    }
    let purchaseObject = data?.object || {};
    let purchaseId = purchaseObject?.id || "";
    let purchaseStatus = purchaseObject?.state || "";
    await createWebhooksEvent({
      webhooksMasterId: id,
      type,
      eventTime: time,
      eventData: {
        id: purchaseId,
        status: purchaseStatus
      }
    });
    switch (type) {
      case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CREATED:
        await handlePurchasePlanUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_ACTIVATED:
        await handlePurchasePlanUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_COMPLETED:
        await handlePurchasePlanUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CONFIRMED:
        await handlePurchasePlanUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_REVIEW_COMPLETED:
        await handlePurchasePlanUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_FAILED:
        await handlePurchasePlanUpdate(purchaseId, purchaseObject);
        break;
      case PURCHASE_PLAN_EVENTS.MF_PURCHASE_PLAN_CANCELLED:
        await handlePurchasePlanUpdate(purchaseId, purchaseObject);
        break;
    }
  } catch (err) {
    console.log(err);
    next(new AppError("Failed to handle purchase plan webhook", import_http_status32.default.BAD_REQUEST));
  }
};

// src/middleware/verify-webhook.ts
var import_http_status33 = __toESM(require("http-status"));
var FP_HMAC_KEY = process.env.FP_HMAC_KEY || "";
var VerifyFPSignatureWebhook = (req, res, next) => {
  try {
    res.status(import_http_status33.default.OK).json({ message: "Webhook received" });
    return next();
  } catch (err) {
    return next(new AppError("Invalid webhook signature. Stay away from this endpoint.", import_http_status33.default.UNAUTHORIZED));
  }
};

// src/webhooks/index.ts
var InitializeWebhooks = () => {
  const router = import_express2.default.Router();
  router.post("/mandate", VerifyFPSignatureWebhook, HandleWebhookEventMandate);
  router.post("/purchase", VerifyFPSignatureWebhook, HandleWebhookEventPurchases);
  router.post("/payment", VerifyFPSignatureWebhook, HandleWebhookEventPayment);
  router.post("/redemption", VerifyFPSignatureWebhook, HandleWebhookEventRedemption);
  router.post("/purchaseplan", VerifyFPSignatureWebhook, HandleWebhookEventPurchasePlan);
  return router;
};

// src/postbacks/index.ts
var import_express3 = __toESM(require("express"));

// src/postbacks/mandate.ts
var import_http_status34 = __toESM(require("http-status"));
var MandateSuccess = async (req, res, next) => {
  try {
    res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Mandate Success</title>
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <style>
                    .btn { padding: 15px 25px; background: #007AFF; color: white; border: none; border-radius: 8px; font-size: 18px; cursor: pointer; }
                </style>
            </head>
            <body>
                <div style="text-align: center; margin-top: 50px;">
                    <h2>Mandate Process Complete</h2>
                    <p>Click the button below to return to Finhite.</p>
                    
                    <a href="fnehitemvp://mandate-success" class="btn">Return to App</a>
                </div>

                <!-- <script>
                    // Optional: Attempt auto-redirect, but the button above is the safety net
                    setTimeout(() => {
                        window.location.href = "fnehitemvp://mandate-success";
                    }, 2000);
                </script> -->
            </body>
            </html>
        `);
  } catch (err) {
    console.log(err);
    next(new AppError("Failed to handle mandate webhook", import_http_status34.default.BAD_REQUEST));
  }
};

// src/postbacks/purchase.ts
var import_http_status35 = __toESM(require("http-status"));
var PurchaseSuccess = async (req, res, next) => {
  try {
    res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Purchase Success</title>
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <style>
                    .btn { padding: 15px 25px; background: #007AFF; color: white; border: none; border-radius: 8px; font-size: 18px; cursor: pointer; }
                </style>
            </head>
            <body>
                <div style="text-align: center; margin-top: 50px;">
                    <h2>Purchase Process Complete</h2>
                    <p>Click the button below to return to Finhite.</p>
                    
                    <a href="fnehitemvp://confirm-payment?paymentCompleted=true" class="btn">Return to App</a>
                </div>

                <!-- <script>
                    // Optional: Attempt auto-redirect, but the button above is the safety net
                    setTimeout(() => {
                        window.location.href = "fnehitemvp://confirm-payment?paymentCompleted=true";
                    }, 2000);
                </script> -->
            </body>
            </html>
        `);
  } catch (err) {
    console.log(err);
    next(new AppError("Failed to handle purchase webhook", import_http_status35.default.BAD_REQUEST));
  }
};

// src/postbacks/index.ts
var InitializePostbacks = () => {
  const router = import_express3.default.Router();
  router.post("/mandate/success", MandateSuccess);
  router.post("/purchase/success", PurchaseSuccess);
  return router;
};

// src/app.ts
var import_path = __toESM(require("path"));
dotenv2.config({ quiet: true });
var app = (0, import_express4.default)();
var PORT = process.env.PORT;
db_default.init((err) => {
  if (err) {
    throw err;
  }
});
var JWTpassportInstance = passport_default.init(import_passport3.default);
app.set("trust proxy", true);
app.use(import_express4.default.static(import_path.default.join(__dirname, "public")));
app.use((0, import_cors.default)({ credentials: true, origin: "*" }));
app.use((0, import_morgan.default)("short"));
app.use((0, import_compression.default)());
app.use(import_body_parser.default.json());
app.use(import_body_parser.default.urlencoded({ extended: true }));
app.use((0, import_cookie_parser.default)());
app.use((req, res, next) => {
  req.headers.client_ip = getClientIpFromRequest(req);
  next();
});
app.use(fintech_primitives_default.API_BASE_URL, router_default.WITH_OUT_TOKEN());
app.use(`${fintech_primitives_default.API_BASE_URL}`, router_default.WITH_TOKEN(JWTpassportInstance));
app.use(`${fintech_primitives_default.WEBHOOKS_BASE_URL}`, InitializeWebhooks());
app.use(`${fintech_primitives_default.POST_BACK_BASE_URL}`, InitializePostbacks());
app.use(GlobalErrorHandler);
var server = import_http.default.createServer(app);
server.listen(PORT, () => {
  InitializeServer();
  console.log(`Server Started at http://localhost:${PORT}`);
});
