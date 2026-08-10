
import { Request, Response, NextFunction } from 'express';
import HttpStatus from 'http-status';
import { AppError } from '../utils/error-handler';
import { getInvestmentAccountByInvestorProfile, updateInvestmentAccountMaster } from '../models/investormasters/investmentaccountmaster';
import { getOneEmailMasterByInvestorId } from '../models/investormasters/emailmaster';
import { getOnePhoneNumberMasterByInvestorProfileId } from '../models/investormasters/phonenumbermaster';
import { getOneBankAccountByInvestorProfile } from '../models/investormasters/bankaccountmaster';
import { getOneAddressByProfileId } from '../models/investormasters/addressmaster';
import { updateMfInvestmentAccount } from '../utils/investment/mf-investment-accounts';
import { resolveExecutionInvestor } from '../logic/execution-investor';

export const CheckInvestorReadiness = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const headerInvestorProfileId = req.headers.investorprofileid as string

		if (!headerInvestorProfileId) {
			return next(new AppError('Missing investorProfileId in user context', HttpStatus.BAD_REQUEST));
		}

		// For a record-only minor, readiness must be checked against the guardian's
		// investment account (the FP-side account that will actually transact).
		const { executionInvestorId } = await resolveExecutionInvestor(headerInvestorProfileId);
		const investorProfileId = executionInvestorId;

		let investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);
		if (!investmentAccount) {
			return next(new AppError('Investment account not found for investor', HttpStatus.BAD_REQUEST));
		}

		let folioDefaults = investmentAccount.folioDefaults || {};
		const missingFields: string[] = [];
		if (!folioDefaults.communicationAddress) missingFields.push('communicationAddress');
		if (!folioDefaults.communicationEmail) missingFields.push('communicationEmail');
		if (!folioDefaults.communicationPhone) missingFields.push('communicationPhone');
		if (!folioDefaults.payoutBankAccount) missingFields.push('payoutBankAccount');

		// If all present, continue
		if (missingFields.length === 0) return next();

		// Try to fetch and update missing fields from respective masters
		const updates: Record<string, any> = {};
		if (missingFields.includes('communicationEmail')) {
			const email = await getOneEmailMasterByInvestorId(investorProfileId);
			const emailMasterId = email?.emailMasterId;
			if (emailMasterId) updates.communicationEmail = emailMasterId;
		}
		if (missingFields.includes('communicationPhone')) {
			const phone = await getOnePhoneNumberMasterByInvestorProfileId(investorProfileId);
			const phoneNumberMasterId = phone?.phoneNumberMasterId;
			if (phoneNumberMasterId) updates.communicationPhone = phoneNumberMasterId;
		}
		if (missingFields.includes('payoutBankAccount')) {
			const bank = await getOneBankAccountByInvestorProfile(investorProfileId);
			const bankAccountMasterId = bank?.bankAccountMasterId;
			if (bankAccountMasterId) updates.payoutBankAccount = bankAccountMasterId;
		}
		if (missingFields.includes('communicationAddress')) {
			const address = await getOneAddressByProfileId(investorProfileId);
			const addressMasterId = address?.addressMasterId;
			if (addressMasterId) updates.communicationAddress = addressMasterId;
		}

		// If any updates found, update folioDefaults
		if (Object.keys(updates).length > 0) {
			await updateInvestmentAccountMaster(String(investmentAccount?._id), { folioDefaults: { ...folioDefaults, ...updates } });

			await updateMfInvestmentAccount(investmentAccount?.investaccountMasterId || '', {
				folio_defaults:
				{
					communication_email_address: updates.communicationEmail || folioDefaults.communicationEmail || "",
					communication_mobile_number: updates.communicationPhone || folioDefaults.communicationPhone || "",
					communication_address: updates.communicationAddress || folioDefaults.communicationAddress || "",
					payout_bank_account: updates.payoutBankAccount || folioDefaults.payoutBankAccount || ""
				}
			});
			investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);
			folioDefaults = investmentAccount?.folioDefaults || {};
		}

		// Check again if any are still missing
		const stillMissing: string[] = [];
		if (!folioDefaults.communicationAddress) stillMissing.push('communicationAddress');
		if (!folioDefaults.communicationEmail) stillMissing.push('communicationEmail');
		if (!folioDefaults.communicationPhone) stillMissing.push('communicationPhone');
		if (!folioDefaults.payoutBankAccount) stillMissing.push('payoutBankAccount');

		if (stillMissing.length > 0) {
			return next(new AppError(`Investor folioDefaults incomplete: ${stillMissing.join(', ')}`, HttpStatus.BAD_REQUEST));
		}

		return next();
	} catch (err) {
		return next(err);
	}
};
