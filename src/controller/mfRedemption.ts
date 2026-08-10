import express from "express";
import HttpStatus from "http-status";
import constantsFP from "../constants/fintech-primitives";
import { logger } from "../utils/logger";
import { createMFRedemption, updateMFRedemption, getMFOrder } from "../utils/purchases/mfpurchases";
import { createOrder, getOrderById, updateOrderById } from "../models/transactionmasters/ordermaster";
import { createTransaction, updateTransactionById, getTransactionByOrderId } from "../models/transactionmasters/transactionmaster";
import { getFundByISIN } from "../models/mutualfundsmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPE, CONSENT_TYPE } from "../enums/transaction";
import { assertConsentValid } from "../logic/transaction-consent";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { removeFromHolding } from "../models/investormasters/holdingsmaster";
import { AppError } from "../utils/error-handler";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";
import fintechPrimitives from "../constants/fintech-primitives";
import { allocateRedemptionAcrossFolios } from "../models/investormasters/holdingsmaster";
import { getBankAccountById } from "../models/investormasters/bankaccountmaster";
import { resolveExecutionInvestor } from "../logic/execution-investor";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";

const CreateRedemption = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId, isin, amount, units, bankAccountId } = req.body;


        const ip_address = req.headers.client_ip

        if (!investorId || !isin || (!amount)) {
            next(new AppError('Missing required fields: investorId, isin, amount', HttpStatus.BAD_REQUEST));
            return;
        }

        const fund = await getFundByISIN(isin);
        if (!fund) return next(new AppError('Fund not found', HttpStatus.NOT_FOUND));

        const { recordedInvestor: investor, executionInvestor, recordedInvestorId, executionInvestorId } = await resolveExecutionInvestor(investorId);

        // Validate bankAccountId belongs to the executing investor (guardian for record-only minor, self otherwise).
        // Minors have no bank of their own; payout must land in the guardian's account.
        if (bankAccountId) {
            const bankAccount = await getBankAccountById(bankAccountId);
            if (!bankAccount || String(bankAccount.investorProfileId) !== executionInvestorId) {
                return next(new AppError('Invalid bank account for this investor', HttpStatus.FORBIDDEN));
            }
        }

        // Allocate against holdings recorded under the minor (or self for adults).
        let folios = await allocateRedemptionAcrossFolios(recordedInvestorId, String(fund._id), amount)


        const orderObj: any = {
            investorId: investor._id,
            executedByInvestorId: executionInvestor._id,
            orderType: ORDER_TYPE.LUMPSUM,
            totalAmount: amount || 0,
            status: ORDER_STATUS.UNDER_REVIEW,
            redemptionDetails: {
                requestedUnits: units,
                requestedAmount: amount,
                bankAccountId: bankAccountId || null,
            },
            items: [{ fundId: fund._id, amountToRedeem: amount || 0, unitsToRedeem: units || undefined }]
        };

        const newOrder = await createOrder(orderObj);
        logger.info('Created local redemption order', { orderId: String(newOrder._id), investorId: String(investor._id), amount, units });

        const txObj: any = {
            orderId: newOrder._id,
            investorId: investor._id,
            executedByInvestorId: executionInvestor._id,
            fundId: fund._id,
            transactionType: TRANSACTION_TYPE.SELL,
            amount: amount || 0,
            units: units || undefined,
            status: TRANSACTION_STATUS.PENDING
        };

        const newTx = await createTransaction(txObj);
        logger.info('Created local redemption transaction', { transactionId: String(newTx._id), orderId: String(newOrder._id) });

        // FP-side execution uses the guardian's mf_investment_account for record-only minors.
        let investmentAccount = await getInvestmentAccountByInvestorProfile(executionInvestorId);

        const payload: any = {
            mf_investment_account: investmentAccount?.investaccountMasterId || "",
            scheme: fund.isin,
            amount: amount,
            units: units,
            folio_number: folios?.[0]?.folioNumber,
            user_ip: ip_address,
        };

        logger.info('Calling Fintech Primitives create MF redemption', { endpoint: constantsFP.ENDPOINTS.CREATE_PATCH_MF_ORDER, payload });

        try {
            const respData = await createMFRedemption(payload);
            logger.info('Fintech Primitives MF redemption response', respData);

            const externalRef = respData?.id || "";
            const oldExternalRedId = respData?.old_id
            if (externalRef) {
                await updateTransactionById(String(newTx._id), {
                    mfRedemptionReferenceId: externalRef, status: TRANSACTION_STATUS.PENDING,
                    mfRedemptionOldReferenceId: oldExternalRedId
                });
            }

            scheduleReconcileRecordOnly(recordedInvestorId);

            return res.status(HttpStatus.CREATED).send({ message: 'Redemption order created', orderId: newOrder._id, transactionId: newTx._id });
        } catch (err: any) {
            logger.error('Fintech Primitives MF redemption call failed', err.response?.data || err.message || err);

            await updateTransactionById(String(newTx._id), { status: TRANSACTION_STATUS.FAILED });
            await updateOrderById(String(newOrder._id), { status: ORDER_STATUS.FAILED });

            next(new AppError('Failed to place redemption with third party', HttpStatus.BAD_GATEWAY));
            return;
        }

    } catch (error: any) {
        logger.error('CreateRedemption error', error);
        return next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

const CompleteRedemption = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId, consentId } = req.body;
        if (!orderId) return next(new AppError('Missing orderId', HttpStatus.BAD_REQUEST));

        const tx = await getTransactionByOrderId(String(orderId));

        if (!tx) {
            return next(new AppError('Transaction not found for the given orderId', HttpStatus.BAD_REQUEST));
        }

        try {
            await assertConsentValid(consentId, { transactionType: CONSENT_TYPE.REDEMPTION, orderId: String(orderId) });
        } catch (consentErr: any) {
            await updateOrderById(String(orderId), { status: ORDER_STATUS.FAILED, errorCode: 'consent_not_verified' });
            await updateTransactionById(String(tx._id), { status: TRANSACTION_STATUS.FAILED });
            return next(consentErr);
        }

        try {

            const { executionInvestorId: redemptionExecId } = await resolveExecutionInvestor(String(tx?.investorId));
            const contactInvestorId = String(redemptionExecId);
            let phoneNumberMaster = await getOnePhoneNumberMasterByInvestorProfileId(contactInvestorId);
            let emailMaster = await getOneEmailMasterByInvestorId(contactInvestorId);

            await updateMFRedemption({
                id: tx.mfRedemptionReferenceId,
                state: ORDER_STATUS.CONFIRMED,
                consent: {
                    email: emailMaster?.email,
                    isd_code: fintechPrimitives.INDIAN_ISD_CODE,
                    mobile: phoneNumberMaster?.phoneNumber
                }
            });

            await updateOrderById(String(orderId), { isConsentUpdated: true });

        } catch (e: any) {
            logger.error('Error updating redemption transaction or holdings for tx', { txId: String(tx._id), error: e });
        }

        scheduleReconcileRecordOnly(tx?.investorId as any);

        return res.status(HttpStatus.OK).send({ message: 'Redemption completed and holdings updated' });
    } catch (error: any) {
        logger.error('CompleteRedemption error', error);
        return next(new AppError('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR));
    }
}

export { CreateRedemption, CompleteRedemption };
