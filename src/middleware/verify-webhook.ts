import { Request, Response, NextFunction } from 'express';
import HttpStatus from 'http-status';
import { AppError } from '../utils/error-handler';
import { extractSignature, generateSignature } from '../utils/events/webooks';

// Set your HMAC key here or fetch from config/env
const FP_HMAC_KEY = process.env.FP_HMAC_KEY || '';

export const VerifyFPSignatureWebhook = (req: Request, res: Response, next: NextFunction) => {
	try {

        console.log(req.body, req.headers, req.header, req.headers['fp-signature'], "WEBHOOK SIGNATURE DETAILS")
        res.status(HttpStatus.OK).json({ message: "Webhook received" });
        
		// const signatureHeader = req.header('FP-Signature');
		// if (!signatureHeader) {
		// 	return next(new AppError('Missing FP-Signature header', HttpStatus.UNAUTHORIZED));
		// }

		// // The payload is the raw body as string (ensure bodyParser does not parse JSON for this route)
		// const payload = req.body as any;
		// const expectedSignature = generateSignature(payload, FP_HMAC_KEY);
		// const receivedSignature = extractSignature(signatureHeader);

		// if (expectedSignature !== receivedSignature) {
		// 	return next(new AppError('Invalid webhook signature. Stay away from this endpoint.', HttpStatus.UNAUTHORIZED));
		// }

		return next();
	} catch (err) {
		return next(new AppError('Invalid webhook signature. Stay away from this endpoint.', HttpStatus.UNAUTHORIZED));
	}
};
