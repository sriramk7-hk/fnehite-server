import { FintechPrimitivesServiceClient, CybrillaPOAGateWayServiceClient } from "./axios"
import fintechPrimitives from "../constants/fintech-primitives"
import { AddPreloadedAMCs } from "../models/amcmaster"
import { AddPreloadedBundleMutualFunds, AddPreloadedIndividualMutualFunds } from "../models/mutualfundsmaster"
import { logger } from "./logger"
import express from "express"
import { customAlphabet } from 'nanoid';
import { StartWorker } from "../worker/worker";
import { RegisterWebhooks } from "../scripts/init-webhooks"
import OrderModel from "../models/transactionmasters/ordermaster";
import TransactionModel from "../models/transactionmasters/transactionmaster";
import investorProfileModal from "../models/investormasters/investorprofilemaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { ORDER_STATUS, TRANSACTION_STATUS, TRANSACTION_PLAN_STATUS, ORDER_TYPE, TRANSACTION_TYPE } from "../enums/transaction";
import { addToHolding, updateHoldingsFolio } from "../models/investormasters/holdingsmaster";
import { increaseGoalCurrentAmount } from "../models/investormasters/goalmaster";

/**
 * The `investorProfileId` unique index was originally created without `sparse: true`.
 * Once record-only minors (which have no FP investorProfileId) exist, a second null
 * insert triggers E11000 against that stale index. Drop it if present so Mongoose
 * can recreate it as a sparse unique index on next model use / next startup sync.
 */
async function syncInvestorProfileIndexes() {
	try {
		const collection = investorProfileModal.collection;
		const indexes = await collection.indexes();
		const stale = indexes.find((idx: any) =>
			idx.name === 'investorProfileId_1' && idx.unique === true && idx.sparse !== true
		);
		if (stale) {
			await collection.dropIndex('investorProfileId_1');
			logger.info('Dropped stale non-sparse index investorProfileId_1 on investorprofiles');
		}
		await investorProfileModal.syncIndexes();
	} catch (err) {
		logger.error('syncInvestorProfileIndexes failed', err);
	}
}

async function InitializeServer() {
	try {

		// await AddPreloadedAMCs()
		// await AddPreloadedIndividualMutualFunds()
		// await AddPreloadedBundleMutualFunds()


		// await RegisterWebhooks()

		await syncInvestorProfileIndexes();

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
		// let res = await FintechPrimitivesServiceClient.get('/v2/mf_purchases')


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

		// let res = await FintechPrimitivesServiceClient.patch('/v2/mf_purchases', {
		// 	"id": "mfp_ac8ef51143564e5ab6fbd3f86324cd89",
		// 	"state": "confirmed",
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

		// console.log("Response Data", res.data?.data?.splice(0, 5))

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

export const calibrateSIP = async (planId: string) => {
	try {
		logger.info(`Starting calibration for SIP plan: ${planId}`);

		// 1. Fetch Plan Details from Third Party
		const planRes = await FintechPrimitivesServiceClient.get(`/v2/mf_purchase_plans/${planId}`);
		const remotePlan = planRes.data;

		if (!remotePlan) {
			logger.error(`Plan ${planId} not found in third party`);
			return;
		}

		// 2. Find and update Parent SIP Order locally
		const parentOrder = await OrderModel.findOne({ mfPurchasePlanReferenceId: planId });
		if (!parentOrder) {
			logger.error(`Parent SIP Order ${planId} not found in local database`);
			return;
		}

		// Map plan state to order status if applicable, otherwise keep it or use a default
		let mappedParentStatus = remotePlan.state;
		if (remotePlan.state === "activated") mappedParentStatus = ORDER_STATUS.CONFIRMED;
		else if (remotePlan.state === "review_completed") mappedParentStatus = ORDER_STATUS.PENDING;
		else if (remotePlan.state === "completed") mappedParentStatus = ORDER_STATUS.SUCCESSFUL;

		const sipUpdateObj: any = {
			transactionPlanStatus: remotePlan.state,
			status: mappedParentStatus,
			"sipDetails.isActive": remotePlan.state === "activated" || remotePlan.state === TRANSACTION_PLAN_STATUS.ACTIVE,
			"sipDetails.activationDate": remotePlan.activated_at,
			"sipDetails.nextInstallmentDate": remotePlan.next_installment_date,
			"sipDetails.lastInstallmentDate": remotePlan.previous_installment_date,
			"sipDetails.filledInstallments": remotePlan.number_of_installments - remotePlan.remaining_installments,
			"sipDetails.totalInstallments": remotePlan.number_of_installments
		};

		await OrderModel.updateOne({ _id: parentOrder._id }, sipUpdateObj);

		// 3. Fetch Purchases for the Plan from Third Party
		const purchasesRes = await FintechPrimitivesServiceClient.get(`/v2/mf_purchases?plan=${planId}`);
		let remotePurchases = purchasesRes.data;

		// Handle paginated or wrapped responses
		if (remotePurchases && !Array.isArray(remotePurchases)) {
			if (Array.isArray(remotePurchases.data)) remotePurchases = remotePurchases.data;
			else if (Array.isArray(remotePurchases.results)) remotePurchases = remotePurchases.results;
		}

		if (!Array.isArray(remotePurchases)) {
			logger.info(`No purchases found for SIP plan: ${planId}`);
			return;
		}

		// 4. Get local transactions for these purchases
		const remotePurchaseIds = remotePurchases.map((p: any) => p.id);
		const localTransactions = await TransactionModel.find({ mfPurchaseReferenceId: { $in: remotePurchaseIds } });
		const localTxMap = new Map(localTransactions.map(tx => [tx.mfPurchaseReferenceId, tx]));

		const orderOps: any[] = [];
		const txOps: any[] = [];
		const postEffects: any[] = [];

		for (const remotePurchase of remotePurchases) {
			const existingTx = localTxMap.get(remotePurchase.id);
			const remoteStatus = remotePurchase.state; // e.g. "successful", "pending", etc.

			// Map remote status to local transaction status
			let mappedTxStatus = TRANSACTION_STATUS.PENDING;
			if (remoteStatus === ORDER_STATUS.SUCCESSFUL) mappedTxStatus = TRANSACTION_STATUS.SUCCESS;
			else if (remoteStatus === ORDER_STATUS.FAILED) mappedTxStatus = TRANSACTION_STATUS.FAILED;
			else if (remoteStatus === ORDER_STATUS.CANCELLED) mappedTxStatus = TRANSACTION_STATUS.CANCELLED;

			const fund = await getFundByISIN(remotePurchase.scheme);

			if (!existingTx) {
				// Case: Missing locally - Create Child Order and Transaction
				logger.info(`Syncing missing purchase record: ${remotePurchase.id}`);

				const childOrderData = {
					investorId: parentOrder.investorId,
					orderType: ORDER_TYPE.LUMPSUM,
					totalAmount: remotePurchase.amount,
					status: remoteStatus, // Exact string from third party: "successful", "pending", etc.
					isSIPPlanOrder: true,
					sipPlanOrderId: parentOrder._id,
					goalId: parentOrder.goalId,
					isLinkedToGoal: parentOrder.isLinkedToGoal,
					placedAt: remotePurchase.created_at,
					items: [{ fundId: fund?._id, amount: remotePurchase.amount }]
				};

				const newOrderId = new OrderModel.base.Types.ObjectId();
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
				// Case: Exists locally - Update if needed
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

		// 5. Execute Batch Operations
		if (orderOps.length > 0) await OrderModel.bulkWrite(orderOps);
		if (txOps.length > 0) await TransactionModel.bulkWrite(txOps);

		// 6. Handle Post-Sync Effects (Holdings, Goals)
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

	} catch (error: any) {
		logger.error(`Calibration failed for SIP plan: ${planId}`, error);
	}
}

export { InitializeServer, formatISODate, isMinor, getClientIpFromRequest, }