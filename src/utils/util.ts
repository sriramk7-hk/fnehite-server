import { FintechPrimitivesServiceClient, CybrillaPOAGateWayServiceClient } from "./axios"
import fintechPrimitives from "../constants/fintech-primitives"
import { AddPreloadedAMCs } from "../models/amcmaster"
import { AddPreloadedBundleMutualFunds, AddPreloadedIndividualMutualFunds } from "../models/mutualfundsmaster"
import { logger } from "./logger"

async function InitializeServer() {
	try {
		
		await AddPreloadedAMCs()
		await AddPreloadedIndividualMutualFunds()
		await AddPreloadedBundleMutualFunds()

	} catch (error: any) {
		if (error.response) {
		    logger.info(error.response.data && error.response.data.error ? error.response.data.error.errors : "");    // This is your specific server error body
		    logger.info(error.response.status);  // e.g., 404, 500
		  } else if (error.request) {
		    logger.info("No response received from server");
		  } else {
		    logger.info("Error details:", error.message);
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

export { InitializeServer, formatISODate, isMinor }