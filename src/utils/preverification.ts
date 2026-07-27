import { CybrillaPOAGateWayServiceClient } from "../utils/axios";
import fintechPrimitives from "../constants/fintech-primitives";
import DB from "./db";
import InvestorProfileModal from "../models/investormasters/investorprofilemaster";
import BankAccountMasterModal from "../models/investormasters/bankaccountmaster";
import { VERIFICATION_STATUS } from "../enums/verification";
import { TYPE_OF_BANK_ACCOUNT } from "../enums/investormasters";

async function createPreVerification(obj: any) {
    try {
        // Accept either the full documented body structure, or a simplified object

        // Only One Bank Accounts can be verified
        const payload: Record<string, any> = {};

        payload.investor_identifier = obj.investor_identifier || obj.pan || undefined;

        if (obj.pan || obj.investor_identifier) payload.pan = { value: obj.pan || obj.investor_identifier };
        if (obj.name) payload.name = { value: obj.name };
        if (obj.dob) payload.date_of_birth = { value: obj.dob };

        if (obj.accountNumber) {
            payload.bank_accounts = [{
                value: {
                    account_number: obj.accountNumber,
                    ifsc_code: obj.ifsc,
                    account_type: TYPE_OF_BANK_ACCOUNT.SAVINGS
                },
                verify_manually_if_required: false
            }];
        }

        console.log("Pre-verification request payload:", payload);

        const response = await CybrillaPOAGateWayServiceClient.post(fintechPrimitives.POA_ENDPOINTS.PRE_VERIFICATION, payload);
        return response.data;
    } catch (error: any) {
        console.log(error?.response?.data?.error || error.message || error);
        throw new Error(error?.response?.data?.message || 'Pre-verification call failed');
    }
}

async function getPreVerification(preVerificationId: string) {
    try {
        const path = `${fintechPrimitives.POA_ENDPOINTS.PRE_VERIFICATION}/${preVerificationId}`;
        const response = await CybrillaPOAGateWayServiceClient.get(path);
        return response.data;
    } catch (error: any) {
        throw new Error(error?.response?.data?.message || 'Pre-verification call failed');
    }
}

export { createPreVerification, getPreVerification };

function parsePreVerificationResponse(resp: any) {
    const cybrillaId = resp?.id;
    const overallStatus = resp?.status;
    
    // 1. PAN & KYC Detection
    const panNode = resp?.pan;
    const pan = {
        value: panNode?.value,
        status: panNode?.status,
        isVerified: panNode?.status === VERIFICATION_STATUS.VERIFIED,
        errorCode: panNode?.status === VERIFICATION_STATUS.FAILED ? panNode?.code : null,
        errorReason: panNode?.status === VERIFICATION_STATUS.FAILED ? panNode?.reason : null,
    }

    // 2. Name Detection
    const nameNode = resp?.name;
    const name = {
        value: nameNode?.value,
        status: nameNode?.status,
        isVerified: nameNode?.status === VERIFICATION_STATUS.VERIFIED,
        errorCode: nameNode?.status === VERIFICATION_STATUS.FAILED ? nameNode?.code : null,
        errorReason: nameNode?.status === VERIFICATION_STATUS.FAILED ? nameNode?.reason : null,
    }

    // 3. DOB Detection
    const dobNode = resp?.date_of_birth;

    const dob = {
        value: dobNode?.value,
        status: dobNode?.status,
        isVerified: dobNode?.status === VERIFICATION_STATUS.VERIFIED,
        errorCode: dobNode?.status === VERIFICATION_STATUS.FAILED ? dobNode?.code : null,
        errorReason: dobNode?.status === VERIFICATION_STATUS.FAILED ? dobNode?.reason : null,
    }

    // 4. Bank Accounts Detection
    let verifiedAccount = { accountNumber: "", ifsc: "", isVerified: false, status: "", errorReason: "", errorCode: "" }
    
    const bankAccount = resp?.bank_accounts && resp.bank_accounts[0] ? resp.bank_accounts[0] : null


    console.log("Bank Account", bankAccount)
    if (bankAccount) {
        const isBankVerified = bankAccount?.status === VERIFICATION_STATUS.VERIFIED;
        verifiedAccount = {
            accountNumber: bankAccount?.value?.account_number,
            ifsc: bankAccount?.value?.ifsc_code,
            status: bankAccount?.status,
            isVerified: isBankVerified,
            errorReason: bankAccount?.status === VERIFICATION_STATUS.FAILED ? bankAccount?.reason : null,
            errorCode: bankAccount?.status === VERIFICATION_STATUS.FAILED ? bankAccount?.code : null
        };   
    }

    // 5. Overall Failure Reason
    // If the top-level readiness failed, or if any critical node failed
    const errorCode = resp?.readiness?.code || null;
    const errorReason = resp?.readiness?.reason || null;

    return {
        cybrillaId,
        overallStatus,
        errorCode,
        errorReason,
        verifiedAccount,
        name, pan, dob
    };
}

async function updateLocalVerificationFlags(investorProfileId: string, parsed: any) {
    const idObj = DB.getObjectId(investorProfileId);
    // update PAN on investor profile if detected
    if (parsed?.pan && typeof parsed.pan.isVerified === 'boolean') {
        try {
            await InvestorProfileModal.findOneAndUpdate({ _id: idObj }, { isPANVerified: parsed.pan.isVerified }, { new: true });
        } catch (e) {
            // ignore update error, but log maybe
        }
    }

    // update bank account(s) if verified
    if (parsed?.verifiedAccount && parsed.verifiedAccount.accountNumber) {
        try {
            const bank = await BankAccountMasterModal.findOne({ investorProfileId: idObj, accountNumber: parsed.verifiedAccount.accountNumber });
            if (bank) {
                await BankAccountMasterModal.findOneAndUpdate({ _id: bank._id }, { isVerified: !!parsed.verifiedAccount.isVerified }, { new: true });

                // If this is the primary bank, mirror status onto InvestorProfile.isBankAccountVerified
                if (bank.isPrimary) {
                    await InvestorProfileModal.findOneAndUpdate({ _id: idObj }, { isBankAccountVerified: !!parsed.verifiedAccount.isVerified }, { new: true });
                }
            }
        } catch (e) {
            // ignore
        }
    }

    return true;
}

export { parsePreVerificationResponse, updateLocalVerificationFlags };