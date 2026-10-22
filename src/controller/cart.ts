import express from "express";
import HttpStatus from "http-status";
import constants from "../constants";
import { logger } from "../utils/logger";
import { AppError } from "../utils/error-handler";
import { getFirstZodError } from "../utils/error-handler";
import { CartLumpsumCheckoutSchema, CartSIPCheckoutSchema } from "../validators/cart";
import { ProcessCartLumpsumCheckout, ProcessCartSIPCheckout } from "../logic/cart";
import { CART_ERROR_MESSAGES } from "../constants/cart";
import { scheduleReconcileRecordOnly } from "../logic/record-only-reconcile";

/**
 * Cart checkout HTTP handlers. Both delegate to the pure logic layer in
 * `logic/cart.ts` and translate validation / domain errors into HTTP
 * responses using the existing `AppError` + `{ status, ... }` convention.
 * Post-checkout (payment, status, complete) reuses the existing endpoints
 * because cart orders carry a `uniqueBundleOrderId` that already flows
 * through the shared payment pipeline.
 */

const CheckoutCartLumpsum = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const parsed = CartLumpsumCheckoutSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(getFirstZodError(parsed.error) || "Invalid cart", HttpStatus.BAD_REQUEST));
        }

        const ipAddress = (req.headers.client_ip as string) || "";

        const result = await ProcessCartLumpsumCheckout({ ...parsed.data, ipAddress });

        scheduleReconcileRecordOnly((parsed.data as any).investorId);

        return res.status(HttpStatus.CREATED).send({
            status: constants.SUCCESS,
            uniqueBundleOrderId: result.uniqueBundleOrderId,
            successCount: result.successCount,
            failedItems: result.failedItems
        });
    } catch (error: any) {
        logger.error("CheckoutCartLumpsum error", error);
        if (error instanceof AppError) return next(error);
        const known = Object.values(CART_ERROR_MESSAGES) as string[];
        if (known.includes(error?.message)) {
            return next(new AppError(error.message, HttpStatus.BAD_REQUEST));
        }
        return next(new AppError("Internal Server Error", HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

const CheckoutCartSIP = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const parsed = CartSIPCheckoutSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(getFirstZodError(parsed.error) || "Invalid cart", HttpStatus.BAD_REQUEST));
        }

        const ipAddress = (req.headers.client_ip as string) || "";

        const result = await ProcessCartSIPCheckout({ ...parsed.data, ipAddress });

        scheduleReconcileRecordOnly((parsed.data as any).investorId);

        return res.status(HttpStatus.CREATED).send({
            status: constants.SUCCESS,
            uniqueBundleOrderId: result.uniqueBundleOrderId,
            successCount: result.successCount,
            failedItems: result.failedItems
        });
    } catch (error: any) {
        logger.error("CheckoutCartSIP error", error);
        if (error instanceof AppError) return next(error);
        const known = Object.values(CART_ERROR_MESSAGES) as string[];
        if (known.includes(error?.message)) {
            return next(new AppError(error.message, HttpStatus.BAD_REQUEST));
        }
        return next(new AppError("Internal Server Error", HttpStatus.INTERNAL_SERVER_ERROR));
    }
};

export { CheckoutCartLumpsum, CheckoutCartSIP };
