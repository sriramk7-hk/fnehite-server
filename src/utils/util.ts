import { FintechPrimitivesServiceClient } from "./axios"
import fintechPrimitives from "../constants/fintech-primitives"

async function InitializeServer() {
	console.log("Fetching States...")
	let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_STATES)

	console.log(res)
}

export { InitializeServer }