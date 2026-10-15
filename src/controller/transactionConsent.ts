import { CHECKOUT_GROUP_KIND, CONSENT_TYPE, ConsentType, ORDER_STATUS } from '../enums/transaction';
import express from "express";
import HttpStatus from "http-status";
import { z } from "zod";
import constants from "../constants";

import { loadPaymentOrders } from '../logic/payment-orders';
import {
attachOrderToConsent, canUserManageInvestor, getConsentStatus, initiateConsent, verifyConsentCode, } from "../logic/transaction-consent";
import CheckoutGroup from '../models/checkout-group';
import { getOrderById } from "../models/transactionmasters/ordermaster";
import { AppError } from "../utils/error-handler";
import { logger } from "../utils/logger";

const InitiateSchema = z.object({
    transactionType: z.enum([CONSENT_TYPE.PURCHASE, CONSENT_TYPE.SIP, CONSENT_TYPE.REDEMPTION]),
    investorId: z.string().min(1),
    orderId: z.string().optional(),
    uniqueBundleOrderId: z.string().optional(),
    snapshot: z.record(z.string(), z.any()).optional(),
    deviceId: z.string().optional(),
});

const VerifySchema = z.object({
    consentId: z.string().min(1),
    holderId: z.string().min(1),
    code: z.string().length(6),
});

const AttachSchema = z.object({
    consentId: z.string().min(1),
    orderId: z.string().min(1),
    uniqueBundleOrderId: z.string().optional(),
});

export const InitiateTransactionConsent = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const parsed = InitiateSchema.safeParse(req.body);
    if (!parsed.success) {
        return next(new AppError("Invalid request", HttpStatus.BAD_REQUEST));
    }
    const { transactionType, investorId, orderId, uniqueBundleOrderId, snapshot, deviceId } = parsed.data;

    const authUserInfoId = (req.user as any)?.userInfoId ? String((req.user as any).userInfoId) : undefined;
    if (!authUserInfoId) {
        return next(new AppError("Unauthorized", HttpStatus.UNAUTHORIZED));
    }
    const allowed = await canUserManageInvestor(authUserInfoId, investorId);
    if (!allowed) {
        return next(new AppError("You are not authorized to initiate consent for this investor", HttpStatus.FORBIDDEN));
    }

    if (uniqueBundleOrderId) {
        const group = await CheckoutGroup.findById(uniqueBundleOrderId);
        if (!group || String(group.investorId) !== investorId || !group.acceptedAt) {
            return next(new AppError('Review this investor selection before verifying consent', 409));
        }
        const expectedType = group.kind === CHECKOUT_GROUP_KIND.SIP ? CONSENT_TYPE.SIP : CONSENT_TYPE.PURCHASE;
        if (transactionType !== expectedType) return next(new AppError('Invalid consent type for selection', 400));
    }

    // When resuming consent on an existing order, verify ownership and eligibility before wasting an OTP.
    if (orderId) {
        try {
            const order = await getOrderById(orderId);
            if (!order) {
                return next(new AppError("Order not found", HttpStatus.NOT_FOUND));
            }
            if (String(order.investorId) !== investorId) {
                return next(new AppError("Order does not belong to this investor", HttpStatus.FORBIDDEN));
            }
            if (order.isConsentUpdated) {
                return next(new AppError("Consent already recorded for this order", HttpStatus.CONFLICT));
            }
            const ineligible: string[] = [ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.CANCELLED, ORDER_STATUS.FAILED];
            if (order.status && ineligible.includes(order.status)) {
                return next(new AppError("Order is not eligible for consent", HttpStatus.CONFLICT));
            }
        } catch (err: any) {
            if (err instanceof AppError) return next(err);
            logger.error("Order lookup failed in InitiateTransactionConsent", err);
            return next(new AppError("Failed to validate order", HttpStatus.INTERNAL_SERVER_ERROR));
        }
    }

    try {
        const boundOrders = transactionType !== CONSENT_TYPE.REDEMPTION && (orderId || uniqueBundleOrderId)
            ? await loadPaymentOrders(uniqueBundleOrderId || orderId!) : [];
        const verifiedSnapshot = boundOrders.length ? {
            investorId, orderIds: boundOrders.map(order => String(order._id)),
            amount: boundOrders.reduce((total, order) => total + Number(order.totalAmount), 0),
            items: boundOrders.map(order => ({ orderId: String(order._id), amount: Number(order.totalAmount), items: order.items })),
        } : snapshot;
        const result = await initiateConsent({
            transactionType: transactionType as ConsentType,
            investorId,
            orderId,
            uniqueBundleOrderId,
            snapshot: verifiedSnapshot,
            ipAddress: (req.headers.client_ip as string) || req.ip,
            userAgent: req.headers["user-agent"] as string | undefined,
            deviceId,
        });
        return res.status(HttpStatus.CREATED).send({ status: constants.SUCCESS, consent: result });
    } catch (err: any) {
        logger.error("InitiateTransactionConsent error", err);
        if (err instanceof AppError) return next(err);
        return next(new AppError("Failed to initiate consent", HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

export const VerifyTransactionConsent = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const parsed = VerifySchema.safeParse(req.body);
    if (!parsed.success) {
        return next(new AppError("Invalid request", HttpStatus.BAD_REQUEST));
    }
    try {
        const result = await verifyConsentCode(parsed.data);
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, consent: result });
    } catch (err: any) {
        if (err instanceof AppError) return next(err);
        logger.error("VerifyTransactionConsent error", err);
        return next(new AppError("Failed to verify consent", HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

export const GetTransactionConsentStatus = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const { consentId } = req.params as { consentId: string };
    if (!consentId) return next(new AppError("Missing consentId", HttpStatus.BAD_REQUEST));
    try {
        const result = await getConsentStatus(consentId);
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, consent: result });
    } catch (err: any) {
        if (err instanceof AppError) return next(err);
        logger.error("GetTransactionConsentStatus error", err);
        return next(new AppError("Failed to fetch consent status", HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

export const AttachOrderToConsent = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const parsed = AttachSchema.safeParse(req.body);
    if (!parsed.success) {
        return next(new AppError("Invalid request", HttpStatus.BAD_REQUEST));
    }
    try {
        const updated = await attachOrderToConsent(parsed.data.consentId, parsed.data.orderId, parsed.data.uniqueBundleOrderId);
        if (!updated) return next(new AppError("Consent not found", HttpStatus.NOT_FOUND));
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, consentId: parsed.data.consentId, orderId: parsed.data.orderId });
    } catch (err: any) {
        if (err instanceof AppError) return next(err);
        logger.error("AttachOrderToConsent error", err);
        return next(new AppError("Failed to attach order to consent", HttpStatus.INTERNAL_SERVER_ERROR));
    }
};
