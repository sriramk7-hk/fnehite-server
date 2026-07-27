import bankAccountMasterModal, { createBankAccountMaster } from "../models/investormasters/bankaccountmaster"
import InvestorProfileModal from "../models/investormasters/investorprofilemaster";
import DB from "../utils/db";
import { createBankAccount } from "../utils/investment/bank-accounts"
import { TYPE_OF_BANK_ACCOUNT } from "../enums/investormasters";
import { logger } from "../utils/logger"
import { createInvestmentAccountMaster, getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { INVESTOR_HOLDING_TYPE } from "../enums/investormasters";
import { createMfInvestmentAccount } from "../utils/investment/mf-investment-accounts";
import { SyncFolioDefaults } from "./investor-logic";

async function InitializeMfInvestmentAccountIfNotPresent(investorProfileId: string, investorProfileIdDb: string) {
    try {
        if (!investorProfileId) throw new Error("Missing investor profile id");

        let mfInvestmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileIdDb);

        if (mfInvestmentAccount) return;

        let resInvestmentAccount = await createMfInvestmentAccount({
            primary_investor: investorProfileId,
            holding_pattern: INVESTOR_HOLDING_TYPE.SINGLE
        })

        if (resInvestmentAccount && resInvestmentAccount.id) {
            await createInvestmentAccountMaster({
                investaccountMasterId: resInvestmentAccount.id,
                investorProfileId: investorProfileIdDb,
                holdingPattern: INVESTOR_HOLDING_TYPE.SINGLE
            })
        }
    } catch (error: any) {
        logger.error("Error initializing mf investment account master:", error);
        throw error;
    }
}

async function InitializeBankAccountMaster(investorProfileId: string, investorProfileIdDb: string, bankAccountObj: any) {
    try {
        if (!investorProfileId) throw new Error("Missing investor profile id");

        let investorObj = {}
        let resBankAccount = await createBankAccount({
            profile: investorProfileId,
            primary_account_holder_name: bankAccountObj.primaryAccountHolderName,
            account_number: bankAccountObj.accountNumber,
            type: TYPE_OF_BANK_ACCOUNT.SAVINGS,
            ifsc_code: bankAccountObj.ifscCode,
        })

        if (resBankAccount && resBankAccount.id) {
            const profileObjectId = DB.getObjectId(investorProfileIdDb);
            // Check if any other banks exist. If not, this is the primary bank.
            const existingBanks = await bankAccountMasterModal.find({ investorProfileId: profileObjectId });
            const isPrimary = existingBanks.length === 0;

            investorObj = await createBankAccountMaster({
                bankAccountMasterId: resBankAccount.id,
                oldBankAccountMasterId: resBankAccount.old_id,
                investorProfileId: investorProfileIdDb,
                primaryAccountHolderName: bankAccountObj.primaryAccountHolderName,
                accountNumber: bankAccountObj.accountNumber,
                ifscCode: bankAccountObj.ifscCode,
                bankName: bankAccountObj.bankName,
                branchName: bankAccountObj.branchName,
                typeOfAccount: TYPE_OF_BANK_ACCOUNT.SAVINGS,
                isPrimary: isPrimary,
                isVerified: false,
            });

            // A newly added bank starts unverified. If it's primary, mirror onto profile-level flag.
            if (isPrimary) {
                await InvestorProfileModal.findOneAndUpdate(
                    { _id: profileObjectId },
                    { isBankAccountVerified: false },
                    { new: true }
                );
            }
        }

        await InitializeMfInvestmentAccountIfNotPresent(investorProfileId, investorProfileIdDb);

        await SyncFolioDefaults(investorProfileIdDb);

        return investorObj;
    } catch (error) {
        logger.error("Error initializing bank account master:", error);
        throw error;
    }
}

export { InitializeBankAccountMaster, InitializeMfInvestmentAccountIfNotPresent }