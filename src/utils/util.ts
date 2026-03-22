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
		
		await AddPreloadedAMCs()
		await AddPreloadedIndividualMutualFunds()
		await AddPreloadedBundleMutualFunds()
		// await RegisterWebhooks();

		// StartWorker();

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

		// let res = await FintechPrimitivesServiceClient.get('/v2/mf_purchases')

		let res = await FintechPrimitivesServiceClient.patch('/v2/mf_purchases', {
			id: "mfp_49daa192c3874513864e1792fbc44a99",
		})

		// let res = await FintechPrimitivesServiceClient.patch('/v2/investor_profiles', {
		// 	"id": "invp_e4ed0a3d5deb4cada12a667c825c381c",
  		// 	"pan": "LLJPK3751M",
		// 	"first_tax_residency": {
		// 		"country": "IN",
		// 		"taxid_type": "pan",
		// 		"taxid_number": "LLJPK3751M"
		// 	},
		// })

		console.log("Create Mandate:", res.data);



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