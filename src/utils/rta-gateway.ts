import { FintechPrimitivesServiceClient } from "./axios"
import fintechPrimitives from "../constants/fintech-primitives"
import redisClient from "./redis"
import { logger } from "./logger"

async function getCountries() {
	let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_COUNTRIES)

	let countries = []

	if (res.data && Array.isArray(res.data.countries)) {
		for (let country of res.data.countries) {
			countries.push({ ansiCode: country.ansi_code, name: country.name })
		}
	}
	await redisClient.set(fintechPrimitives.REDIS_CACHE_KEYS.COUNTRIES, JSON.stringify(countries));

	return countries;
}

async function getStates() {
	let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_STATES)

	let states = []

	console.log("States Response:", res.data);
	if (res.data && Array.isArray(res.data.states)) {
		for (let state of res.data.states) {
			states.push({ ansiCode: state.state_code, name: state.name, countryCode: state.country_ansi_code })
		}
	}

	return states;
}

async function getPincodeInformation(pincode: string) {
	let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_PINCODE_INFORMATION(pincode))

	let pincodeData = {
		code: "", city: "", district: "", stateName: "", countryAnsiCode: "", countryName: ""
	}

	let countries =await redisClient.get(fintechPrimitives.REDIS_CACHE_KEYS.COUNTRIES);

	if (res.data && res.data.code) {
		pincodeData.code = res.data.code;
		pincodeData.city = res.data.city;
		pincodeData.district = res.data.district;
		pincodeData.stateName = res.data.state_name;
		pincodeData.countryAnsiCode = res.data.country_ansi_code;
		pincodeData.countryName = res.data.country_name;

		if (countries) {
			let countriesList = JSON.parse(countries);
			let country = countriesList.find((c: any) => c.ansiCode === pincodeData.countryAnsiCode);
			if (country) {
				pincodeData.countryName = country.name;
			}
		}
	}

	return pincodeData;
}

async function getIFSCInformation(ifsc: string) {
	try {

		let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_IFSC_INFORMATION(ifsc))

		let ifscData = {
			ifscCode: "", micrCode: "", branchName: "", branchAddress: "", bankName: "", contact: "",
			city: "", district: "", state: ""
		}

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
	} catch (error: any) {
		logger.error("Error Fetching IFSC information:", error.response?.data || error.message || error, error.response?.data?.error?.errors);
    	throw new Error("Failed to fetch IFSC information");
	}
}

async function getAMCs() {
	let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_AMC_INFORMATION)

	let amcs = []

	if (res.data && Array.isArray(res.data.amcs)) {
		for (let amc of res.data.amcs) {
			amcs.push({ id: amc.id, name: amc.name, active: amc.active, amcCode: amc.amc_code })
		}
	}

	return amcs;
}


export { getCountries, getStates, getPincodeInformation, getIFSCInformation, getAMCs }