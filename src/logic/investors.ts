import constants from "../constants";
import { getBankAccounts } from "../models/investormasters/bankaccountmaster";
import { formatISODate } from "../utils/util";
import { getTotalInvestmentByInvestorIds } from "../models/investormasters/holdingsmaster";

const TransformUsersToInvestorProfiles = async (data: any) => {

    let bankAccounts = await getBankAccounts()
    let investments = await getTotalInvestmentByInvestorIds(data.map((val: any) => val._id), true)

    let investors = data.map((val: any) => {

        let userBankAccounts = bankAccounts.filter((bankAccount: any) => bankAccount.investorProfileId.toString() === val._id.toString());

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
            isMember: val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS,
            dateOfBirth: formatISODate(val.dateOfBirth),
            investedAmount: foldingInfo?.totalInvested || 0,
            totalFunds: foldingInfo?.totalFunds || 0,
            currentValue: foldingInfo?.currentValue || 0,
            change: foldingInfo?.currentValue - foldingInfo?.totalInvested || 0,
            percentChange: foldingInfo?.totalInvested ? ((foldingInfo?.currentValue - foldingInfo?.totalInvested) / foldingInfo?.totalInvested) * 100 : 0,
            banks: userBankAccounts.map((bankAccount: any) => ({
                primaryAccountHolderName: bankAccount.primaryAccountHolderName,
                bankName: bankAccount.bankName,
                ifscCode: bankAccount.ifscCode,
                branchName: bankAccount.branchName,
                accountNumber: bankAccount.accountNumber,
                isVerified: bankAccount.isVerified,
            }))
        }
    })

    return investors;

}

export { TransformUsersToInvestorProfiles }