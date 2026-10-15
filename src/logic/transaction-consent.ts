import HttpStatus from "http-status";
import { nanoid } from "nanoid";
import constants from "../constants";
import { CONSENT_STATUS, CONSENT_TYPE, CONSENT_VERIFIED_VIA, ConsentType } from "../enums/transaction";
import { getOneEmailMasterByInvestorId } from "../models/investormasters/emailmaster";
import { getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { getOnePhoneNumberMasterByInvestorProfileId } from "../models/investormasters/phonenumbermaster";
import { getMemberInfoById } from "../models/members";
import {
createConsentRecord, getConsentRecordByConsentId, updateConsentRecordByConsentId, } from "../models/transactionmasters/consentrecord";
import { emailSender } from "../utils/email-sender";
import { AppError } from "../utils/error-handler";
import { logger } from "../utils/logger";
import { compareOtpCode, deleteOtpHash, generateOtpCode, getOtpHash, hashOtpCode, storeOtpHash } from "../utils/otp-code";
import { smsSender } from "../utils/sms-sender";
import { resolveExecutionInvestor } from "./execution-investor";

const CODE_TTL_SECONDS = 10 * 60;
const MAX_ATTEMPTS_PER_HOLDER = 5;

/**
 * Answers "is the logged-in user allowed to act on this investor profile?"
 * True when the profile is the user's own, or belongs to a Member whose parentId matches the user.
 */
export const canUserManageInvestor = async (
    userInfoId: string,
    investorProfileId: string,
): Promise<boolean> => {
    if (!userInfoId || !investorProfileId) return false;
    const profile = await getProfileById(investorProfileId);
    if (!profile) return false;

    if (profile.userType === constants.RELATIONAL_DB_NAMES.USERS) {
        return String(profile.userInfo) === String(userInfoId);
    }
    if (profile.userType === constants.RELATIONAL_DB_NAMES.MEMBERS) {
        const member = await getMemberInfoById(String(profile.userInfo));
        return !!member && String(member.parentId) === String(userInfoId);
    }
    return false;
};

export type HolderContact = {
    holderId: string;
    investorProfileId: string;
    phoneNumber?: string | undefined;
    email?: string | undefined;
    isPrimary: boolean;
};

export type InitiateConsentInput = {
    transactionType: ConsentType;
    investorId: string;
    orderId?: string | undefined;
    uniqueBundleOrderId?: string | undefined;
    snapshot?: Record<string, any> | undefined;
    ipAddress?: string | undefined;
    userAgent?: string | undefined;
    deviceId?: string | undefined;
};

export type InitiateConsentResult = {
    consentId: string;
    holders: Array<{ holderId: string; maskedPhone: string; maskedEmail: string; phoneDelivered: boolean; emailDelivered: boolean }>;
    expiresInSeconds: number;
    expiresAt: Date;
};

const consentKey = (consentId: string, holderId: string) => `consent:${consentId}:${holderId}`;

const maskPhone = (phone?: string): string => {
    if (!phone) return "";
    if (phone.length <= 4) return "****";
    return `${"*".repeat(Math.max(0, phone.length - 4))}${phone.slice(-4)}`;
};

const maskEmail = (email?: string): string => {
    if (!email) return "";
    const [local, domain] = email.split("@");
    if (!domain || !local) return "***";
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${"*".repeat(Math.max(1, local.length - visible.length))}@${domain}`;
};

/**
 * Returns all holders whose OTPs must be collected for a transaction on this investment account.
 * Today: single-holder — resolver returns [primaryInvestor]. When InvestmentAccountMaster
 * grows a holders[] array, this is the only function that needs to change.
 */
export const resolveHoldersForTransaction = async (investorId: string): Promise<{
    holders: HolderContact[];
    investmentAccountId?: string | undefined;
}> => {
    const investor = await getProfileById(investorId);
    if (!investor) {
        throw new AppError("Investor profile not found", HttpStatus.NOT_FOUND);
    }

    // For a record-only minor, the holder authorising is the guardian — pull contacts + investment account from them.
    const { executionInvestor, executionInvestorId } = await resolveExecutionInvestor(investorId);

    const investmentAccount = await getInvestmentAccountByInvestorProfile(executionInvestorId);
    const phoneRecord = await getOnePhoneNumberMasterByInvestorProfileId(executionInvestorId);
    const emailRecord = await getOneEmailMasterByInvestorId(executionInvestorId);

    if (!phoneRecord?.phoneNumber && !emailRecord?.email) {
        throw new AppError("No contact details on file for holder", HttpStatus.PRECONDITION_FAILED);
    }

    const holder: HolderContact = {
        holderId: String(executionInvestor._id),
        investorProfileId: String(executionInvestor._id),
        phoneNumber: phoneRecord?.phoneNumber,
        email: emailRecord?.email,
        isPrimary: true,
    };

    return {
        holders: [holder],
        investmentAccountId: investmentAccount?._id ? String(investmentAccount._id) : undefined,
    };
};

const dispatchOtpToHolder = async (
    consentId: string,
    holder: HolderContact,
    code: string,
): Promise<{ phoneDelivered: boolean; emailDelivered: boolean; phoneSentAt?: Date | undefined; emailSentAt?: Date | undefined }> => {
    const smsBody = `FINHITE consent code: ${code} (valid 10 min). Do not share with anyone.`;
    const emailSubject = "Your FINHITE transaction consent code";
    const emailHtml = `<p>Your FINHITE transaction consent code is <b>${code}</b>. It expires in 10 minutes.</p><p>If you did not request this, please ignore this email.</p>`;
    const emailText = `Your FINHITE transaction consent code is ${code}. It expires in 10 minutes.`;

    const results = await Promise.allSettled([
        holder.phoneNumber
            ? smsSender.send({ phone: holder.phoneNumber, code, body: smsBody })
            : Promise.reject(new Error("no phone")),
        holder.email
            ? emailSender.send({ to: holder.email, subject: emailSubject, html: emailHtml, text: emailText })
            : Promise.reject(new Error("no email")),
    ]);

    const phoneDelivered = results[0].status === "fulfilled";
    const emailDelivered = results[1].status === "fulfilled";

    if (results[0].status === "rejected" && holder.phoneNumber) {
        logger.error(`Consent SMS dispatch failed for ${consentId}/${holder.holderId}`, results[0].reason);
    }
    if (results[1].status === "rejected" && holder.email) {
        logger.error(`Consent email dispatch failed for ${consentId}/${holder.holderId}`, results[1].reason);
    }

    return {
        phoneDelivered,
        emailDelivered,
        phoneSentAt: phoneDelivered ? new Date() : undefined,
        emailSentAt: emailDelivered ? new Date() : undefined,
    };
};

export const initiateConsent = async (input: InitiateConsentInput): Promise<InitiateConsentResult> => {
    const { transactionType, investorId, orderId, uniqueBundleOrderId, snapshot, ipAddress, userAgent, deviceId } = input;

    if (!Object.values(CONSENT_TYPE).includes(transactionType)) {
        throw new AppError("Invalid transactionType", HttpStatus.BAD_REQUEST);
    }

    const { holders, investmentAccountId } = await resolveHoldersForTransaction(investorId);

    const consentId = nanoid(24);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + CODE_TTL_SECONDS * 1000);

    const holderRecords: any[] = [];
    const responseHolders: InitiateConsentResult["holders"] = [];

    for (const holder of holders) {
        const code = generateOtpCode();
        const hash = await hashOtpCode(code);
        await storeOtpHash(consentKey(consentId, holder.holderId), hash, CODE_TTL_SECONDS);

        const delivery = await dispatchOtpToHolder(consentId, holder, code);

        if (!delivery.phoneDelivered && !delivery.emailDelivered) {
            // clean up the hash so a caller can retry without stale state
            await deleteOtpHash(consentKey(consentId, holder.holderId));
            throw new AppError("Failed to deliver consent code to holder", HttpStatus.BAD_GATEWAY);
        }

        holderRecords.push({
            holderId: holder.holderId,
            investorProfileId: holder.investorProfileId,
            phoneNumber: holder.phoneNumber,
            email: holder.email,
            otpSentAtPhone: delivery.phoneSentAt,
            otpSentAtEmail: delivery.emailSentAt,
            phoneDeliveryStatus: delivery.phoneDelivered ? "sent" : "failed",
            emailDeliveryStatus: delivery.emailDelivered ? "sent" : "failed",
            attempts: 0,
            lockedOut: false,
        });

        responseHolders.push({
            holderId: holder.holderId,
            maskedPhone: maskPhone(holder.phoneNumber),
            maskedEmail: maskEmail(holder.email),
            phoneDelivered: delivery.phoneDelivered,
            emailDelivered: delivery.emailDelivered,
        });
    }

    await createConsentRecord({
        consentId,
        transactionType,
        orderId,
        uniqueBundleOrderId,
        investorId,
        investmentAccountId,
        holders: holderRecords,
        status: CONSENT_STATUS.PENDING,
        requestedAt: now,
        expiresAt,
        ipAddress,
        userAgent,
        deviceId,
        transactionSnapshot: snapshot,
    });

    logger.info(`Consent initiated`, { consentId, transactionType, investorId, orderId, holderCount: holders.length });

    return { consentId, holders: responseHolders, expiresInSeconds: CODE_TTL_SECONDS, expiresAt };
};

export type VerifyConsentInput = {
    consentId: string;
    holderId: string;
    code: string;
};

export type VerifyConsentResult = {
    status: string;
    allVerified: boolean;
    holdersVerified: string[];
    holdersPending: string[];
};

export const verifyConsentCode = async (input: VerifyConsentInput): Promise<VerifyConsentResult> => {
    const { consentId, holderId, code } = input;

    const record = await getConsentRecordByConsentId(consentId);
    if (!record) throw new AppError("Consent not found", HttpStatus.NOT_FOUND);

    if (record.status === CONSENT_STATUS.VERIFIED) {
        return buildVerifyResult(record);
    }

    if (record.status !== CONSENT_STATUS.PENDING) {
        throw new AppError(`Consent is ${record.status}, cannot verify`, HttpStatus.BAD_REQUEST);
    }

    if (record.expiresAt.getTime() < Date.now()) {
        await updateConsentRecordByConsentId(consentId, {
            status: CONSENT_STATUS.EXPIRED,
            failureReason: "code_expired",
        });
        throw new AppError("Consent expired. Restart the flow.", HttpStatus.BAD_REQUEST);
    }

    const holderIdx = record.holders.findIndex((h: any) => h.holderId === holderId);
    if (holderIdx === -1) throw new AppError("Holder not part of this consent", HttpStatus.BAD_REQUEST);
    const holder: any = record.holders[holderIdx];

    if (holder.verifiedAt) {
        return buildVerifyResult(record);
    }

    if (holder.lockedOut) {
        throw new AppError("Too many attempts. Restart the flow.", HttpStatus.TOO_MANY_REQUESTS);
    }

    const hash = await getOtpHash(consentKey(consentId, holderId));
    if (!hash) {
        // Redis hash gone but record still PENDING → treat as expired
        await updateConsentRecordByConsentId(consentId, { status: CONSENT_STATUS.EXPIRED, failureReason: "code_missing" });
        throw new AppError("Code expired. Restart the flow.", HttpStatus.BAD_REQUEST);
    }

    const ok = await compareOtpCode(code, hash);
    holder.attempts = (holder.attempts || 0) + 1;

    if (!ok) {
        if (holder.attempts >= MAX_ATTEMPTS_PER_HOLDER) {
            holder.lockedOut = true;
            await deleteOtpHash(consentKey(consentId, holderId));
            record.holders.set(holderIdx, holder);
            await updateConsentRecordByConsentId(consentId, {
                holders: record.holders,
                status: CONSENT_STATUS.FAILED,
                failureReason: "max_attempts_exceeded",
            });
            throw new AppError("Too many incorrect attempts. Consent cancelled.", HttpStatus.TOO_MANY_REQUESTS);
        }
        record.holders.set(holderIdx, holder);
        await updateConsentRecordByConsentId(consentId, { holders: record.holders });
        throw new AppError("Incorrect code", HttpStatus.BAD_REQUEST);
    }

    holder.verifiedAt = new Date();
    // With a single shared code delivered to both channels we can't tell which the user read.
    // Record 'phone' if a phone number was on file, else 'email' — either delivery satisfies audit.
    holder.verifiedVia = holder.phoneNumber ? CONSENT_VERIFIED_VIA.PHONE : CONSENT_VERIFIED_VIA.EMAIL;
    record.holders.set(holderIdx, holder);
    await deleteOtpHash(consentKey(consentId, holderId));

    const allVerified = record.holders.every((h: any) => !!h.verifiedAt);
    const updates: Record<string, any> = { holders: record.holders };
    if (allVerified) {
        updates.status = CONSENT_STATUS.VERIFIED;
        updates.verifiedAt = new Date();
    }
    const updated = await updateConsentRecordByConsentId(consentId, updates);
    logger.info(`Consent holder verified`, { consentId, holderId, allVerified });

    return buildVerifyResult(updated!);
};

const buildVerifyResult = (record: any): VerifyConsentResult => {
    const verified: string[] = [];
    const pending: string[] = [];
    for (const h of record.holders) {
        if (h.verifiedAt) verified.push(h.holderId);
        else pending.push(h.holderId);
    }
    return {
        status: record.status,
        allVerified: record.status === CONSENT_STATUS.VERIFIED,
        holdersVerified: verified,
        holdersPending: pending,
    };
};

export const getConsentStatus = async (consentId: string) => {
    const record = await getConsentRecordByConsentId(consentId);
    if (!record) throw new AppError("Consent not found", HttpStatus.NOT_FOUND);
    return {
        consentId: record.consentId,
        transactionType: record.transactionType,
        status: record.status,
        orderId: record.orderId,
        requestedAt: record.requestedAt,
        verifiedAt: record.verifiedAt,
        expiresAt: record.expiresAt,
        holders: record.holders.map((h: any) => ({
            holderId: h.holderId,
            maskedPhone: maskPhone(h.phoneNumber),
            maskedEmail: maskEmail(h.email),
            verifiedAt: h.verifiedAt,
            lockedOut: h.lockedOut,
        })),
    };
};

export type AssertConsentExpectation = {
    investorId?: string;
    uniqueBundleOrderId?: string;
    transactionType: ConsentType;
    orderId?: string;
};

/**
 * Middleware-facing assertion. Throws AppError on any invalid state so the caller
 * can catch and rollback the associated order.
 */
export const assertConsentValid = async (consentId: string | undefined, expected: AssertConsentExpectation): Promise<void> => {
    if (!consentId) throw new AppError("Missing consentId", HttpStatus.FORBIDDEN);

    const record = await getConsentRecordByConsentId(consentId);
    if (!record) throw new AppError("Consent not found", HttpStatus.FORBIDDEN);

    if (record.transactionType !== expected.transactionType) {
        throw new AppError("Consent is for a different transaction type", HttpStatus.FORBIDDEN);
    }

    if (expected.investorId && String(record.investorId) !== expected.investorId) throw new AppError('Consent belongs to another investor', 403);
    if (expected.uniqueBundleOrderId && record.uniqueBundleOrderId !== expected.uniqueBundleOrderId) throw new AppError('Consent belongs to another group', 403);
    if (expected.orderId && String(record.orderId || '') !== String(expected.orderId)) {
        throw new AppError("Consent is not linked to this order", HttpStatus.FORBIDDEN);
    }

    if (record.status === CONSENT_STATUS.EXPIRED) {
        throw new AppError("Consent expired", HttpStatus.FORBIDDEN);
    }
    if (record.status === CONSENT_STATUS.FAILED) {
        throw new AppError("Consent was cancelled due to failed verification", HttpStatus.FORBIDDEN);
    }
    if (record.status !== CONSENT_STATUS.VERIFIED) {
        throw new AppError("Consent not verified", HttpStatus.FORBIDDEN);
    }

    if (record.expiresAt.getTime() < Date.now()) {
        await updateConsentRecordByConsentId(consentId, { status: CONSENT_STATUS.EXPIRED, failureReason: "used_after_expiry" });
        throw new AppError("Consent expired", HttpStatus.FORBIDDEN);
    }
};

/**
 * Attach an orderId to an existing consent record. Useful when consent is initiated
 * before the local order is created (frontend UX where OTP screen precedes the API call).
 */
export const attachOrderToConsent = async (consentId: string, orderId: string, uniqueBundleOrderId?: string) => {
    return updateConsentRecordByConsentId(consentId, { orderId, uniqueBundleOrderId });
};
