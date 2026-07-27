import { createPreVerification, getPreVerification, parsePreVerificationResponse, updateLocalVerificationFlags } from "../utils/preverification";
import { createVerificationTransaction, findVerificationByInvestorAndIdentifiers, updateVerificationTransaction } from "../models/verificationtransaction";
import { VERIFICATION_STATUS } from "../enums/verification";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { logger } from "../utils/logger";

type RunPreVerificationInput = {
    investorProfileId: string;
    pan?: string;
    name?: string;
    dob?: string | Date;
    ifsc?: string;
    accountNumber?: string;
    isPanVerification?: boolean;
    isBankVerification?: boolean;
};

type RunPreVerificationResult = {
    ok: boolean;
    isPanVerified?: boolean;
    isBankVerified?: boolean;
    error?: string;
};

export async function runPreVerification(input: RunPreVerificationInput): Promise<RunPreVerificationResult> {
    const { investorProfileId, pan, name, ifsc, dob, accountNumber, isPanVerification, isBankVerification } = input;

    if (!investorProfileId) {
        return { ok: false, error: "investorProfileId is required" };
    }

    const investorProfile = await getProfileById(investorProfileId);
    if (!investorProfile) {
        return { ok: false, error: "Investor profile not found" };
    }

    const identifiers: Record<string, any> = {};
    if (pan) identifiers.pan = pan;
    if (accountNumber) identifiers.accountNumber = accountNumber;

    const existing = await findVerificationByInvestorAndIdentifiers(investorProfileId, identifiers);

    if (existing && existing.cybrillaId && existing.status !== VERIFICATION_STATUS.FAILED) {
        const remote = await getPreVerification(existing.cybrillaId);
        const parsed = parsePreVerificationResponse(remote);
        await updateVerificationTransaction(String(existing._id), {
            cybrillaId: parsed.cybrillaId, status: parsed.overallStatus, errorCode: parsed.errorCode, errorReason: parsed.errorReason,
            name: parsed.name, pan: parsed.pan, dob: parsed.dob, bank: parsed.verifiedAccount
        });
        await updateLocalVerificationFlags(investorProfileId, parsed);

        return {
            ok: true,
            ...(isPanVerification ? { isPanVerified: parsed.pan.isVerified } : {}),
            ...(isBankVerification ? { isBankVerified: parsed.verifiedAccount.isVerified } : {}),
        };
    }

    const newTx = await createVerificationTransaction({ investorProfileId, status: VERIFICATION_STATUS.CREATED });
    try {
        const remoteResp = await createPreVerification({ pan, name, dob, accountNumber, ifsc, investor_identifier: investorProfile?.pan });
        const parsed = parsePreVerificationResponse(remoteResp);
        await updateVerificationTransaction(String(newTx._id), {
            cybrillaId: parsed.cybrillaId, status: parsed.overallStatus, errorCode: parsed.errorCode, errorReason: parsed.errorReason,
            name: parsed.name, pan: parsed.pan, dob: parsed.dob, bank: parsed.verifiedAccount
        });
        await updateLocalVerificationFlags(investorProfileId, parsed);

        return {
            ok: true,
            ...(isPanVerification ? { isPanVerified: parsed.pan.isVerified } : {}),
            ...(isBankVerification ? { isBankVerified: parsed.verifiedAccount.isVerified } : {}),
        };
    } catch (err: any) {
        const reason = err?.response?.data?.message || err?.message || "Cybrilla call failed";
        await updateVerificationTransaction(String(newTx._id), { status: VERIFICATION_STATUS.FAILED, errorReason: reason });
        return { ok: false, error: reason };
    }
}

// Fire-and-forget wrapper: swallows errors after logging so callers can
// safely trigger verification without awaiting or handling rejection.
export function triggerPreVerificationAsync(input: RunPreVerificationInput): void {
    void runPreVerification(input)
        .then((res) => {
            if (!res.ok) {
                logger.error(`Async pre-verification failed for ${input.investorProfileId}: ${res.error}`);
            }
        })
        .catch((err) => {
            logger.error(`Async pre-verification threw for ${input.investorProfileId}: ${err?.message || err}`);
        });
}
