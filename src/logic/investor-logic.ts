import { getInvestmentAccountByInvestorProfile, updateInvestmentAccountMaster } from "../models/investormasters/investmentaccountmaster";
import emailMasterModal from "../models/investormasters/emailmaster";
import phoneNumberMasterModal from "../models/investormasters/phonenumbermaster";
import bankAccountMasterModal from "../models/investormasters/bankaccountmaster";
import addressMasterModal from "../models/investormasters/addressmaster";
import { updateMfInvestmentAccount } from "../utils/investment/mf-investment-accounts";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import { logger } from "../utils/logger";
import DB from "../utils/db";

/**
 * Synchronizes the folio defaults (email, phone, address, bank) for an investor
 * across the local database and the third-party API.
 */
export async function SyncFolioDefaults(investorProfileIdDb: string) {
    try {
        const investorProfileId = DB.getObjectId(investorProfileIdDb);

        // 1. Get current investment account
        let investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileIdDb);
        if (!investmentAccount) {
            logger.warn(`No investment account found for investor ${investorProfileIdDb} during SyncFolioDefaults`);
            return;
        }

        // 2. Fetch primary/default records
        let [email, phone, address, bank] = await Promise.all([
            emailMasterModal.findOne({ investorProfileId: investorProfileId, isPrimary: true }),
            phoneNumberMasterModal.findOne({ investorProfileId: investorProfileId, isPrimary: true }),
            addressMasterModal.findOne({ investorProfileId: investorProfileId, isPrimary: true }),
            bankAccountMasterModal.findOne({ investorProfileId: investorProfileId, isPrimary: true })
        ]);

        if (!email) email = await emailMasterModal.findOne({ investorProfileId: investorProfileId }).sort({ createdAt: -1 });
        if (!phone) phone = await phoneNumberMasterModal.findOne({ investorProfileId: investorProfileId }).sort({ createdAt: -1 });
        if (!address) address = await addressMasterModal.findOne({ investorProfileId: investorProfileId }).sort({ createdAt: -1 });
        if (!bank) bank = await bankAccountMasterModal.findOne({ investorProfileId: investorProfileId }).sort({ createdAt: -1 });

        const updates: Record<string, any> = {};
        if (email?.emailMasterId) updates.communicationEmail = email.emailMasterId;
        if (phone?.phoneNumberMasterId) updates.communicationPhone = phone.phoneNumberMasterId;
        if (address?.addressMasterId) updates.communicationAddress = address.addressMasterId;
        if (bank?.bankAccountMasterId) updates.payoutBankAccount = bank.bankAccountMasterId;

        if (Object.keys(updates).length === 0) return;

        // 3. Update local DB
        await updateInvestmentAccountMaster(String(investmentAccount._id), { folioDefaults: { ...investmentAccount.folioDefaults, ...updates } });

        // 4. Update Third-Party API
        await updateMfInvestmentAccount(investmentAccount.investaccountMasterId || "", {
            folio_defaults: {
                communication_email_address: updates.communicationEmail || investmentAccount.folioDefaults?.communicationEmail || "",
                communication_mobile_number: updates.communicationPhone || investmentAccount.folioDefaults?.communicationPhone || "",
                communication_address: updates.communicationAddress || investmentAccount.folioDefaults?.communicationAddress || "",
                payout_bank_account: updates.payoutBankAccount || investmentAccount.folioDefaults?.payoutBankAccount || ""
            }
        });

        logger.info(`Folio defaults synchronized for investor ${investorProfileIdDb}`);
    } catch (error) {
        logger.error(`Error in SyncFolioDefaults for investor ${investorProfileIdDb}:`, error);
    }
}

/**
 * Calculates the profile completion percentage for an investor.
 */
export async function CalculateProfileCompletion(investorProfileIdDb: string) {
    try {
        const profile = await getProfileById(investorProfileIdDb);
        if (!profile) return { percentage: 0, missingFields: ["Profile not found"] };

        const investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileIdDb);
        const folioDefaults = investmentAccount?.folioDefaults || {};

        const criteria = [
            { label: "PAN Verified", status: profile.isPANVerified },
            { label: "KYC Verified", status: profile.isKycVerified },
            { label: "Bank Account Verified", status: profile.isBankAccountVerified },
            { label: "Email Address", status: !!folioDefaults.communicationEmail },
            { label: "Phone Number", status: !!folioDefaults.communicationPhone },
            { label: "Communication Address", status: !!folioDefaults.communicationAddress },
            { label: "Payout Bank Account", status: !!folioDefaults.payoutBankAccount }
        ];

        const completedCount = criteria.filter(c => c.status).length;
        const totalCount = criteria.length;
        const percentage = Math.round((completedCount / totalCount) * 100);
        const missingFields = criteria.filter(c => !c.status).map(c => c.label);

        return {
            percentage,
            completedCount,
            totalCount,
            missingFields
        };
    } catch (error) {
        logger.error(`Error in CalculateProfileCompletion for investor ${investorProfileIdDb}:`, error);
        return { percentage: 0, missingFields: ["Error calculating completion"] };
    }
}
