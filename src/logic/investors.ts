import constants from "../constants";
import { getBankAccounts } from "../models/investormasters/bankaccountmaster";
import { formatISODate } from "../utils/util";
import { getTotalInvestmentByInvestorIds } from "../models/investormasters/holdingsmaster";
import { getAllMandates } from "../models/transactionmasters/mandatemaster";
import { MANDATE_STATUS } from "../enums/transaction";
import { getAllAddresses } from "../models/investormasters/addressmaster";
import { getInvestmentAccountReportsByMFInvestmentAccountIds } from "../models/investormasters/report";
import { getInvestmentAccountsByInvestorProfileIds } from "../models/investormasters/investmentaccountmaster";
import { getAllEmails } from "../models/investormasters/emailmaster";
import { getAllPhoneNumbers } from "../models/investormasters/phonenumbermaster";

const TransformRawMandateData = (mandate: any) => {
    return {
        id: mandate._id,
        mandateType: mandate.mandateType,
        mandateName: mandate.mandateName,
        bankAccountId: mandate.bankAccountId?._id,
        bankAccountName: mandate.bankAccountId?.bankName,
        bankAccountNumber: mandate.bankAccountId?.accountNumber,
        maxAmount: parseFloat(mandate.maxAmount),
        isActive: mandate.status === MANDATE_STATUS.ACTIVE,
        startDate: formatISODate(mandate.startDate),
        endDate: formatISODate(mandate.endDate),
    };
};


const TransformUsersToInvestorProfiles = async (data: any) => {

    let bankAccounts = await getBankAccounts()
    let mandates = await getAllMandates()
    let addresses = await getAllAddresses()
    let emails = await getAllEmails()
    let phoneNumbers = await getAllPhoneNumbers()
    let investmountAccounts = await getInvestmentAccountsByInvestorProfileIds(data.map((val: any) => val._id))
    let investmentAccountReports = await getInvestmentAccountReportsByMFInvestmentAccountIds(investmountAccounts.map((val: any) => val._id))

    let investAccountMap = new Map()
    investmountAccounts.forEach((inv: any) => {
        investAccountMap.set(inv.investorProfileId.toString(), inv._id.toString())
    })

    let investors = data.map((val: any) => {

        let userBankAccounts = bankAccounts.filter((bankAccount: any) => bankAccount.investorProfileId.toString() === val._id.toString());
        let userMandates = mandates.filter((mandate: any) => mandate.investorId.toString() === val._id.toString());
        let userAddresses = addresses.find((address: any) => address.investorProfileId.toString() === val._id.toString());
        let userEmails = emails.filter((email: any) => email.investorProfileId.toString() === val._id.toString());
        let userPhoneNumbers = phoneNumbers.filter((phoneNumber: any) => phoneNumber.investorProfileId.toString() === val._id.toString());

        let userInfoObj = val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS ? {
            id: val._id,
            name: val.name,
            profileImage: val.userInfo?.profileImage?.storageKey,
        } : {
            id: val._id,
            name: val.name,
            profileImage: val.userInfo?.profileImage?.storageKey,
        }

        let mfInvestmentAccountId = investAccountMap.get(val._id.toString())
        let investAccountInfo = investmentAccountReports.find((inv: any) => inv.mfInvestmentAccountId.toString() === mfInvestmentAccountId)


        return {
            ...userInfoObj,
            pan: val.pan,
            isPanVerified: val.isPANVerified,
            address: userAddresses ? {
                id: userAddresses._id,
                addressLine1: userAddresses.addressLine1,
                addressLine2: userAddresses.addressLine2,
                city: userAddresses.city,
                state: userAddresses.state,
                country: userAddresses.country,
                postalCode: userAddresses.postalCode,
                natureOfAddress: userAddresses.natureOfAddress,
            } : null,
            isMember: val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS,
            emails: userEmails.map((email: any) => ({
                id: email._id,
                email: email.email,
                isVerified: email.isVerified,
                isPrimary: email.isPrimary
            })),
            phones: userPhoneNumbers.map((phoneNumber: any) => ({
                id: phoneNumber._id,
                phoneNumber: phoneNumber.phoneNumber,
                isd: phoneNumber.isd,
                isVerified: phoneNumber.isVerified,
                isPrimary: phoneNumber.isPrimary
            })),
            dateOfBirth: formatISODate(val.dateOfBirth),
            investedAmount: investAccountInfo?.investaccountGains?.investedAmount || 0,
            currentValue: investAccountInfo?.investaccountGains?.currentValue || 0,
            change: investAccountInfo?.investaccountGains?.unrealizedGain || 0,
            percentChange: investAccountInfo?.investaccountGains?.absoluteReturn || 0,
            xirr: investAccountInfo?.investaccountGains?.xirr || 0,
            banks: userBankAccounts.map((bankAccount: any) => ({
                id: bankAccount._id,
                primaryAccountHolderName: bankAccount.primaryAccountHolderName,
                bankName: bankAccount.bankName,
                ifscCode: bankAccount.ifscCode,
                branchName: bankAccount.branchName,
                accountNumber: bankAccount.accountNumber,
                isVerified: bankAccount.isVerified,
                isPrimary: bankAccount.isPrimary,
            })),
            mandates: userMandates.map((mandate: any) => {
                return TransformRawMandateData(mandate);
            })
        }
    })

    return investors;

}

export { TransformUsersToInvestorProfiles, TransformRawMandateData }