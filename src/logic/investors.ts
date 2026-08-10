import constants from "../constants";
import { getBankAccounts } from "../models/investormasters/bankaccountmaster";
import { formatISODate } from "../utils/util";
import { getTotalInvestmentByInvestorIds } from "../models/investormasters/holdingsmaster";
import { getAllMandates } from "../models/transactionmasters/mandatemaster";
import { MANDATE_STATUS } from "../enums/transaction";
import { getAllAddresses } from "../models/investormasters/addressmaster";
import { getSchemeWiseReportsByMFInvestmentAccountIds } from "../models/investormasters/report";
import { getInvestmentAccountsByInvestorProfileIds } from "../models/investormasters/investmentaccountmaster";
import { getAllEmails } from "../models/investormasters/emailmaster";
import { getAllPhoneNumbers } from "../models/investormasters/phonenumbermaster";
import { sumSchemeMetrics, weightedXirr } from "../utils/investment/aggregations";
import { resolveProfileImageKeys } from "../utils/media";
import { computeRecordOnlyKPIs } from "./record-only-kpis";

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
    let schemeWiseReports = await getSchemeWiseReportsByMFInvestmentAccountIds(investmountAccounts.map((val: any) => val._id))
    let profileImageMap = await resolveProfileImageKeys(data.map((val: any) => val.userInfo?.profileImage))

    // Pre-compute locally-derived KPIs for any record-only minors (guardian's NAV × minor's units).
    const recordOnlyIds = data.filter((v: any) => v.recordOnly).map((v: any) => String(v._id));
    const recordOnlyKPIs = new Map<string, Awaited<ReturnType<typeof computeRecordOnlyKPIs>>>();
    await Promise.all(recordOnlyIds.map(async (id: string) => {
        recordOnlyKPIs.set(id, await computeRecordOnlyKPIs(id));
    }));

    let investAccountMap = new Map()
    investmountAccounts.forEach((inv: any) => {
        investAccountMap.set(inv.investorProfileId.toString(), inv._id.toString())
    })

    let schemeWiseByAccount = new Map<string, any[]>()
    schemeWiseReports.forEach((report: any) => {
        schemeWiseByAccount.set(report.mfInvestmentAccountId.toString(), report.schemeWiseReturns || [])
    })

    let investors = data.map((val: any) => {

        let userBankAccounts = bankAccounts.filter((bankAccount: any) => bankAccount.investorProfileId.toString() === val._id.toString());
        let userMandates = mandates.filter((mandate: any) => mandate.investorId.toString() === val._id.toString());
        let allUserAddresses = addresses.filter((address: any) => address.investorProfileId.toString() === val._id.toString());
        let userAddresses = allUserAddresses.find((address: any) => address.isPrimary) || allUserAddresses[0];
        let userEmails = emails.filter((email: any) => email.investorProfileId.toString() === val._id.toString());
        let userPhoneNumbers = phoneNumbers.filter((phoneNumber: any) => phoneNumber.investorProfileId.toString() === val._id.toString());

        let userInfoObj = {
            id: val._id,
            name: val.name,
            profileImage: profileImageMap.get(val.userInfo?.profileImage),
        }

        let mfInvestmentAccountId = investAccountMap.get(val._id.toString())
        let schemes = mfInvestmentAccountId ? (schemeWiseByAccount.get(mfInvestmentAccountId) || []) : []
        let { investedAmount, currentValue, unrealizedGain, absoluteReturn } = sumSchemeMetrics(schemes)
        let xirr = weightedXirr(schemes, (s: any) => s?.xirr, (s: any) => s?.currentValue)

        if (val.recordOnly) {
            const kpis = recordOnlyKPIs.get(String(val._id))?.aggregate;
            if (kpis) {
                investedAmount = kpis.investedAmount;
                currentValue = kpis.currentValue;
                unrealizedGain = kpis.unrealizedGain;
                absoluteReturn = kpis.absoluteReturn;
                xirr = kpis.xirr;
            }
        }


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
                countryCode: userAddresses.countryCode,
                postalCode: userAddresses.postalCode,
                natureOfAddress: userAddresses.natureOfAddress,
                isPrimary: userAddresses.isPrimary,
            } : null,
            isMember: val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS,
            isMinor: Boolean(val.isMinor),
            recordOnly: Boolean(val.recordOnly),
            guardianInvestorProfileId: val.guardianInvestorProfileId ? String(val.guardianInvestorProfileId) : null,
            guardianName: val.guardianName || null,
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
            investedAmount,
            currentValue,
            change: unrealizedGain,
            percentChange: absoluteReturn,
            xirr,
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