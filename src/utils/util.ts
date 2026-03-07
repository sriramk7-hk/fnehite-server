import { FintechPrimitivesServiceClient, CybrillaPOAGateWayServiceClient } from "./axios"
import fintechPrimitives from "../constants/fintech-primitives"
import { AddPreloadedAMCs } from "../models/amcmaster"
import { AddPreloadedBundleMutualFunds, AddPreloadedIndividualMutualFunds } from "../models/mutualfundsmaster"

async function InitializeServer() {
	try {


		// ===========================================================================
		
		// await AddPreloadedAMCs()
		// await AddPreloadedIndividualMutualFunds()
		// await AddPreloadedBundleMutualFunds()

		// ===========================================================================






		// console.log("Fetching States...")
		// let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_AMC_INFORMATION)


		// console.log(res)


		// let res = await CybrillaPOAGateWayServiceClient.post('/poa/pre_verifications', {
		//     "investor_identifier": "ABCPD3751E",
		//     "pan": {
		//         "value": "ABCPD3751E"
		//     },
		//     "name": {
		//         "value": "Vicky"
		//     },
		//     "date_of_birth": {
		//         "value": "2000-01-01"
		//     },
		//     "bank_accounts": [       
		//         {
		//             "value": {
		//                 "account_number": "92001091294",
		//                 "ifsc_code": "UTIB0003093",
		//                 "account_type": "savings",
		//                 "bank_account_proof":  null                
		//             },
		//             "verify_manually_if_required": false
		//         }
		//     ]
		// })

		// let res = await CybrillaPOAGateWayServiceClient.get('/poa/pre_verifications/pv_800365350527484382b3aaa201eb107c')


		// let res = await FintechPrimitivesServiceClient.post("/v2/investor_profiles", {
		// 	  "type": "individual",
		// 	  "tax_status": "resident_individual",
		// 	  "name": "Tony Soprano",
		// 	  "date_of_birth": "2002-09-18",
		// 	  "gender": "male",
		// 	  "occupation": "business",
		// 	  "pan": "DWEPS2837G",
		// 	  "country_of_birth": "IN",
		// 	  "place_of_birth": "IN",
		// 	  "use_default_tax_residences": "false",
		// 	  "first_tax_residency": {
		// 	    "country": "IN",
		// 	    "taxid_type": "pan",
		// 	    "taxid_number": "DWEPS2837G"
		// 	  },
		// 	  "source_of_wealth": "salary",
		// 	  "income_slab": "upto_1lakh",
		// 	  "pep_details": "not_applicable",
		// 	  "ip_address": "192.92.12.39"
		// 	})

		// response: {
		//   object: 'investor_profile',
		//   id: 'invp_1b44b8d46f54495fa7b8dc682ab911ae',
		//   type: 'individual',
		//   tax_status: 'resident_individual',
		//   ip_address: '192.92.12.39',
		//   created_at: '2026-01-20T20:13:19+05:30',
		//   name: 'Tony Soprano',
		//   date_of_birth: '2002-09-18',
		//   gender: 'male',
		//   occupation: 'business',
		//   pan: 'DWEPS2837G',
		//   guardian_name: null,
		//   guardian_date_of_birth: null,
		//   guardian_pan: null,
		//   signature: null,
		//   country_of_birth: 'IN',
		//   nationality_country: null,
		//   citizenship_countries: null,
		//   place_of_birth: 'IN',
		//   first_tax_residency: { country: 'IN', taxid_type: 'pan', taxid_number: 'DWEPS2837G' },
		//   second_tax_residency: null,
		//   third_tax_residency: null,
		//   fourth_tax_residency: null,
		//   source_of_wealth: 'salary',
		//   income_slab: 'upto_1lakh',
		//   pep_details: 'not_applicable',
		//   employer: null,
		//   father_name: null,
		//   mother_name: null,
		//   aadhaar_number: null,
		//   marital_status: null
		// }


		// let res = await FintechPrimitivesServiceClient.post("/v2/bank_accounts", {
		//   "profile": "invp_1b44b8d46f54495fa7b8dc682ab911ae",
		//   "primary_account_holder_name": "Tony Soprano",
		//   "account_number": "98123459204",
		//   "type": "savings",
		//   "ifsc_code": "HDFC0001330",
		// })

		// response: {
		//   object: 'bank_account',
		//   id: 'bac_a2a43cb722b24c9584d9e5b7f058d271',
		//   old_id: 1,
		//   profile: 'invp_1b44b8d46f54495fa7b8dc682ab911ae',
		//   primary_account_holder_name: 'Tony Soprano',
		//   account_number: '98123459204',
		//   type: 'savings',
		//   ifsc_code: 'HDFC0001330',
		//   cancelled_cheque: null,
		//   branch_name: 'THE MALL CHHOTI BARADARI',
		//   bank_name: 'HDFC BANK',
		//   branch_address: '3THE MALLCHHOTI BARADARI',
		//   branch_contact_number: '9815331111',
		//   branch_city: 'PATIALA',
		//   branch_district: 'PATIALA',
		//   branch_state: 'PUNJAB',
		//   sole_proprietorship: null,
		//   created_at: '2026-01-20T20:16:47+05:30'
		// }

		// let res = await FintechPrimitivesServiceClient.post("/v2/addresses", {
		//   "profile": "invp_1b44b8d46f54495fa7b8dc682ab911ae",
		//   "line1": "342, 2nd main, 1st crosss",
		//   "line2": "JP Nagar 2nd phase",
		//   "country": "IN",
		//   "postal_code": "560078",
		//   "nature": "residential"
		// })

		// response: {
		//   object: 'address',
		//   id: 'addr_2c984b120c304f13b37637fbd7045bea',
		//   profile: 'invp_1b44b8d46f54495fa7b8dc682ab911ae',
		//   line1: '342, 2nd main, 1st crosss',
		//   line2: 'JP Nagar 2nd phase',
		//   line3: null,
		//   city: 'Bengaluru',
		//   state: 'KARNATAKA',
		//   postal_code: '560078',
		//   country: 'IN',
		//   nature: 'residential',
		//   created_at: '2026-01-21T14:51:32+05:30'
		// }


		// let res = await FintechPrimitivesServiceClient.post("/v2/phone_numbers", {
		//   "profile": "invp_1b44b8d46f54495fa7b8dc682ab911ae",
		//   "isd": "91",
		//   "number": "9012893478"
		// })

		// response: {
		//   object: 'phone_number',
		//   id: 'phone_5413482c23cb4be2b3aa2dd7b05d6914',
		//   profile: 'invp_1b44b8d46f54495fa7b8dc682ab911ae',
		//   isd: '91',
		//   number: '9012893478',
		//   belongs_to: null,
		//   created_at: '2026-01-21T14:52:13+05:30'
		// }


		// let res = await FintechPrimitivesServiceClient.post("/v2/email_addresses", {
		//   "profile": "invp_1b44b8d46f54495fa7b8dc682ab911ae",
		//   "email": "tony.soprano@gmail.com"
		// })

		// response: {
		//   object: 'email_address',
		//   id: 'email_69b1c083c4a04e43be7bc952b29dad14',
		//   profile: 'invp_1b44b8d46f54495fa7b8dc682ab911ae',
		//   email: 'tony.soprano@gmail.com',
		//   belongs_to: null,
		//   created_at: '2026-01-21T14:52:51+05:30'
		// }


		// let res = await FintechPrimitivesServiceClient.post("/v2/mf_investment_accounts", {
		//   "primary_investor": "invp_1b44b8d46f54495fa7b8dc682ab911ae",
		//   "holding_pattern": "single"
		// })

		// response: {
		//   object: 'mf_investment_account',
		//   id: 'mfia_8fd124103de24d698e83586082ceecb1',
		//   old_id: 1,
		//   primary_investor_pan: 'DWEPS2837G',
		//   second_investor_pan: null,
		//   third_investor_pan: null,
		//   primary_investor: 'invp_1b44b8d46f54495fa7b8dc682ab911ae',
		//   second_investor: null,
		//   third_investor: null,
		//   primary_investor_old_id: null,
		//   second_investor_old_id: null,
		//   third_investor_old_id: null,
		//   holding_pattern: 'single',
		//   created_at: '2026-01-21T14:53:32+05:30',
		//   folio_defaults: {
		//     communication_email_address: null,
		//     communication_mobile_number: null,
		//     communication_address: null,
		//     overseas_communication_address: null,
		//     payout_bank_account: null,
		//     nominee1: null,
		//     nominee1_allocation_percentage: null,
		//     nominee1_identity_proof_type: null,
		//     nominee1_guardian_identity_proof_type: null,
		//     nominee2: null,
		//     nominee2_allocation_percentage: null,
		//     nominee2_identity_proof_type: null,
		//     nominee2_guardian_identity_proof_type: null,
		//     nominee3: null,
		//     nominee3_allocation_percentage: null,
		//     nominee3_identity_proof_type: null,
		//     nominee3_guardian_identity_proof_type: null,
		//     demat_account: null,
		//     nominations_info_visibility: null
		//   }
		// }

		// let res = await FintechPrimitivesServiceClient.post("/v2/mf_investment_accounts", {
		//   "primary_investor": "invp_1b44b8d46f54495fa7b8dc682ab911ae",
		//   "holding_pattern": "single"
		// })

		// response: {
		//   object: 'mf_investment_account',
		//   id: 'mfia_8fd124103de24d698e83586082ceecb1',
		//   old_id: 1,
		//   primary_investor_pan: 'DWEPS2837G',
		//   second_investor_pan: null,
		//   third_investor_pan: null,
		//   primary_investor: 'invp_1b44b8d46f54495fa7b8dc682ab911ae',
		//   second_investor: null,
		//   third_investor: null,
		//   primary_investor_old_id: null,
		//   second_investor_old_id: null,
		//   third_investor_old_id: null,
		//   holding_pattern: 'single',
		//   created_at: '2026-01-21T14:53:32+05:30',
		//   folio_defaults: {
		//     communication_email_address: null,
		//     communication_mobile_number: null,
		//     communication_address: null,
		//     overseas_communication_address: null,
		//     payout_bank_account: null,
		//     nominee1: null,
		//     nominee1_allocation_percentage: null,
		//     nominee1_identity_proof_type: null,
		//     nominee1_guardian_identity_proof_type: null,
		//     nominee2: null,
		//     nominee2_allocation_percentage: null,
		//     nominee2_identity_proof_type: null,
		//     nominee2_guardian_identity_proof_type: null,
		//     nominee3: null,
		//     nominee3_allocation_percentage: null,
		//     nominee3_identity_proof_type: null,
		//     nominee3_guardian_identity_proof_type: null,
		//     demat_account: null,
		//     nominations_info_visibility: null
		//   }
		// }

		// let res = await FintechPrimitivesServiceClient.post("/v2/mf_purchases", {
		//   "mf_investment_account": "mfia_8fd124103de24d698e83586082ceecb1",
		//   "scheme": "INF109K01TP7",
		//   "amount": 10000,
		//   "user_ip": "10.0.128.12"
		// })

		// let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_FUND_INFORMATION("INF209K01090"))



		// console.log("RESPONSE ==>", res.data)
	} catch (error: any) {
		if (error.response) {
		    // The server responded with a status code outside the 2xx range
		    console.log(error.response.data && error.response.data.error ? error.response.data.error.errors : "");    // This is your specific server error body
		    console.log(error.response.status);  // e.g., 404, 500
		  } else if (error.request) {
		    // The request was made but no response was received
		    console.log("No response received from server");
		  } else {
		    // Something happened in setting up the request
		    console.log("Error details:", error.message);
		  }
	}
}

export { AddPreloadedAMCs, AddPreloadedIndividualMutualFunds, InitializeServer }