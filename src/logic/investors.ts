import constants from "../constants";
import { getBankAccounts } from "../models/investormasters/bankaccountmaster";
import { formatISODate } from "../utils/util";

const TransformUsersToInvestorProfiles = async (data: any) => {

    let bankAccounts = await getBankAccounts()

    let investors = data.map((val: any) => {

        let userBankAccounts = bankAccounts.filter((bankAccount: any) => bankAccount.investorProfileId.toString() === val._id.toString());

        let userInfoObj = val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS ? {
                id: val._id,
                name: val.name
            } : {
                id: val._id,
                name: val.name
            }

        return {
            ...userInfoObj,
            pan: val.pan,
            isPanVerified: val.isPANVerified,
            isMember: val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS,
            dateOfBirth: formatISODate(val.dateOfBirth),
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