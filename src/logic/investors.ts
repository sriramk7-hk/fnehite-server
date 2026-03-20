import constants from "../constants";
import { getBankAccounts } from "../models/investormasters/bankaccountmaster";
import { formatISODate } from "../utils/util";
import { getTotalInvestmentByInvestorIds } from "../models/investormasters/holdingsmaster";
import { getAllMandates } from "../models/transactionmasters/mandatemaster";
import { MANDATE_STATUS } from "../enums/transaction";
import { getAllAddresses } from "../models/investormasters/addressmaster";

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
    let investments = await getTotalInvestmentByInvestorIds(data.map((val: any) => val._id), true)
    let mandates = await getAllMandates()
    let addresses = await getAllAddresses()

    let investors = data.map((val: any) => {

        let userBankAccounts = bankAccounts.filter((bankAccount: any) => bankAccount.investorProfileId.toString() === val._id.toString());
        let userMandates = mandates.filter((mandate: any) => mandate.investorId.toString() === val._id.toString());
        let userAddresses = addresses.find((address: any) => address.investorProfileId.toString() === val._id.toString());

        let userInfoObj = val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS ? {
                id: val._id,
                name: val.name
            } : {
                id: val._id,
                name: val.name
            }
        
        let foldingInfo = investments.find((inv: any) => inv.investorId.toString() === val._id.toString())
        
        return {
            ...userInfoObj,
            pan: val.pan,
            isPanVerified: val.isPANVerified,
            address: userAddresses ? {
                addressLine1: userAddresses.addressLine1,
                addressLine2: userAddresses.addressLine2,
                city: userAddresses.city,
                state: userAddresses.state,
                country: userAddresses.country,
                postalCode: userAddresses.postalCode,
                natureOfAddress: userAddresses.natureOfAddress,
            } : null,
            isMember: val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS,
            dateOfBirth: formatISODate(val.dateOfBirth),
            investedAmount: foldingInfo?.totalInvested || 0,
            totalFunds: foldingInfo?.totalFunds || 0,
            currentValue: foldingInfo?.currentValue || 0,
            change: foldingInfo?.currentValue - foldingInfo?.totalInvested || 0,
            percentChange: foldingInfo?.totalInvested ? ((foldingInfo?.currentValue - foldingInfo?.totalInvested) / foldingInfo?.totalInvested) * 100 : 0,
            banks: userBankAccounts.map((bankAccount: any) => ({
                id: bankAccount._id,
                primaryAccountHolderName: bankAccount.primaryAccountHolderName,
                bankName: bankAccount.bankName,
                ifscCode: bankAccount.ifscCode,
                branchName: bankAccount.branchName,
                accountNumber: bankAccount.accountNumber,
                isVerified: bankAccount.isVerified,
            })),
            mandates: userMandates.map((mandate: any) => {
                return TransformRawMandateData(mandate);
            })
        }
    })

    return investors;

}

export { TransformUsersToInvestorProfiles, TransformRawMandateData }