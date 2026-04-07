import { FintechPrimitivesServiceClient, CybrillaPOAGateWayServiceClient } from "./axios"
import fintechPrimitives from "../constants/fintech-primitives"
import { AddPreloadedAMCs } from "../models/amcmaster"
import { AddPreloadedBundleMutualFunds, AddPreloadedIndividualMutualFunds } from "../models/mutualfundsmaster"
import { logger } from "./logger"
import express from "express"
import { customAlphabet } from 'nanoid';
import { StartWorker } from "../worker/worker";
import { RegisterWebhooks } from "../scripts/init-webhooks"

async function InitializeServer() {
	try {

		// await AddPreloadedAMCs()
		// await AddPreloadedIndividualMutualFunds()
		// await AddPreloadedBundleMutualFunds()


		// await RegisterWebhooks()

		StartWorker();

		// let res = await FintechPrimitivesServiceClient.post('/api/pg/mandates', {
		// 	"mandate_type": "E_MANDATE",
		// 	"bank_account_id": 13,
		// 	"mandate_limit": 100,
		// 	"provider_name": "CYBRILLAPOA"
		// })

		// let res = await FintechPrimitivesServiceClient.post('/api/pg/payments/emandate/auth', {
		// 	"mandate_id": 1,
		// 	"payment_postback_url": "https://example.com/"
		// })

		// mfp_f69e042267144236aa19b2bc929276fe
		// let res = await FintechPrimitivesServiceClient.post('/v2/mf_purchases/mfp_1e9c83f21389467c9714f30a77274a67/retry')
		// let res = await FintechPrimitivesServiceClient.get('/v2/mf_purchases?plan=mfpp_ab91cc77ef3440eba822817896331852')


		// let res = await FintechPrimitivesServiceClient.get('/v2/investor_profiles/invp_5a021a2e55704bcfb98286b5af05db28')

		// let res = await FintechPrimitivesServiceClient.post('/v2/related_parties', {
		// 	"profile": "invp_7e377f908c814e1d8ffea4b37bc9f36c",
		// 	"name": "Adhin",
		// 	"date_of_birth": "2004-10-03",
		// 	"relationship": "brother"
		// })

		// let res = await FintechPrimitivesServiceClient.get('/v2/related_parties?profile=invp_98ed035c20b9431aa368586c3b1d83fb')

		// let res = await FintechPrimitivesServiceClient.post('/api/kyc/check', {
		// "pan": "LLJPK3751M"
		// })

		// let res = await FintechPrimitivesServiceClient.get('/api/pg/payments')

		// let res = await FintechPrimitivesServiceClient.post('/api/pg/payments/netbanking', {
		// 	"amc_order_ids": [12],
		// 	"bank_account_id": 17,
		// 	"payment_postback_url": "https://example.com/",
		// 	method: "UPI"
		// })

		// {
		// 	id: 27,
		// 	token_url: 'https://finhite.s.finprim.com/api/pg/payments/netbanking/ondc?txnId=84ce7595-e43b-4968-92c3-a17c933ddc41'
		// }

		// let res = await FintechPrimitivesServiceClient.patch('/v2/mf_redemptions', {
		// 	"id": "mfr_7db6e3f861d1424bacd3fac2c2eb1b3d",
		// 	"state": "confirmed",
		// 	"consent": {
		// 		email: "mp@gh.com",
		// 		isd_code: "91",
		// 		mobile: "9042046701"
		// 	}
		// })


		// let res = await FintechPrimitivesServiceClient.post('/v2/transactions/reports/investment_account_wise_returns', {
		// 	"mf_investment_account": "mfia_536705f3ab5b421f97b1f76e7182c952"
		// })

		// let res = await FintechPrimitivesServiceClient.post('/v2/transactions/reports/fund_scheme_category_wise_aum_summary')

		// let res = await FintechPrimitivesServiceClient.post('/v2/transactions/reports/scheme_wise_returns', {
		// 	mf_investment_account: "mfia_536705f3ab5b421f97b1f76e7182c952"
		// })

		// let res = await FintechPrimitivesServiceClient.post('/v2/phone_numbers', {
		// 	"profile": "invp_98ed035c20b9431aa368586c3b1d83fb",
		// 	"isd": "91",
		// 	"number": "9042046701",
		// 	"belongs_to": "guardian"
		// })

		// console.log("Response Data", res.data)

	} catch (error: any) {
		if (error.response) {
			logger.error(error.response.data && error.response.data.error ? error.response.data.error : "");    // This is your specific server error body
			logger.error(error.response.status);  // e.g., 404, 500
		} else if (error.request) {
			logger.error("No response received from server");
		} else {
			logger.error("Error details:", error.message);
		}
	}
}

function formatISODate(date: Date) {
	return date.toISOString().split('T')[0];
}

/**
 * Returns true if the given dateOfBirth represents an age under 18 years.
 * Accepts a Date or an ISO date string. Invalid dates return false.
 */
function isMinor(dateOfBirth: Date | string): boolean {
	const dob = typeof dateOfBirth === 'string' ? new Date(dateOfBirth) : dateOfBirth;
	if (!(dob instanceof Date) || isNaN(dob.getTime())) return false;

	const today = new Date();
	let age = today.getFullYear() - dob.getFullYear();
	const monthDiff = today.getMonth() - dob.getMonth();
	if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
		age -= 1;
	}
	return age < 18;
}

const getClientIpFromRequest = (req: express.Request): string | undefined => {
	const headers = req.headers;

	let ip: string | string[] | undefined =
		headers['x-forwarded-for'] ||
		headers['x-real-ip'] ||
		headers['cf-connecting-ip'] ||
		req.socket?.remoteAddress;

	if (!ip && 'connection' in req) {
		ip = (req as any).connection?.remoteAddress;
	}

	if (Array.isArray(ip)) {
		ip = ip[0];
	}

	if (!ip) return undefined;

	if (typeof ip === 'string' && ip.startsWith('::ffff:')) {
		ip = ip.replace('::ffff:', '');
	}

	return ip;
};

export const generateClientId = (): string => {
	const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
	const nanoid = customAlphabet(alphabet, 12);

	const id = nanoid();

	const parts = id.match(/.{1,4}/g);
	return `FIN-${parts?.join('-')}`;
};

export { InitializeServer, formatISODate, isMinor, getClientIpFromRequest, }