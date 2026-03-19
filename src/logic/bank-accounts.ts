import { createBankAccountMaster } from "../models/investormasters/bankaccountmaster"
import { createBankAccount } from "../utils/investment/bank-accounts"
import { TYPE_OF_BANK_ACCOUNT } from "../enums/investormasters";
import { logger } from "../utils/logger"
import { createInvestmentAccountMaster, getInvestmentAccountByInvestorProfile } from "../models/investormasters/investmentaccountmaster";
import { INVESTOR_HOLDING_TYPE } from "../enums/investormasters";
import { createMfInvestmentAccount } from "../utils/investment/mf-investment-accounts";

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
            investorObj = await createBankAccountMaster({
                bankAccountMasterId: resBankAccount.id,
                oldBankAccountMasterId: resBankAccount.old_id,
                investorProfileId: investorProfileIdDb,
                primaryAccountHolderName: bankAccountObj.primaryAccountHolderName,
                accountNumber: bankAccountObj.accountNumber,
                ifscCode: bankAccountObj.ifscCode,
                bankName: bankAccountObj.bankName,
                branchName: bankAccountObj.branchName,
                typeOfAccount: TYPE_OF_BANK_ACCOUNT.SAVINGS
            });
        }

        await InitializeMfInvestmentAccountIfNotPresent(investorProfileId, investorProfileIdDb);

        return investorObj;
    } catch (error) {
        logger.error("Error initializing bank account master:", error);
        throw error;
    }
}

export { InitializeBankAccountMaster }