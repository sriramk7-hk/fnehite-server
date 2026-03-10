import { createInvestorProfile } from "../utils/investment/investor-profile";
import { formatISODate } from "../utils/util";
import { createEmailAddress } from "../utils/investment/email-addresses";
import { createPhoneNumber } from "../utils/investment/phone-numbers";
import { DEFAULT_ISD } from "../enums/investormasters";
import { createProfile } from "../models/investormasters/investorprofilemaster";
import { createEmailMaster } from "../models/investormasters/emailmaster";
import { createPhoneNumberMaster } from "../models/investormasters/phonenumbermaster";
import constants from "../constants";
import { INVESTOR_TYPE, TAX_STATUS } from "../enums/investormasters";
import { logger } from "../utils/logger";

async function InitializeEmailMaster(investorProfileId: string, email: string) {
     let resEmailAddress = await createEmailAddress({
        profile: investorProfileId,
        email: email
    })

    if (resEmailAddress && resEmailAddress.id) {
        await createEmailMaster({
            emailMasterId: resEmailAddress.id,
            investorProfileId: investorProfileId,
            email: email,
            isVerified: false,
        });
    }

}

async function InitializePhoneNumberMaster(investorProfileId: string, mobileNumber: string) {
    let resPhoneNumber = await createPhoneNumber({
        profile: investorProfileId,
        isd: DEFAULT_ISD,
        number: mobileNumber
    })

    if (resPhoneNumber && resPhoneNumber.id) {
        await createPhoneNumberMaster({
            phoneNumberMasterId: resPhoneNumber.id,
            investorProfileId: investorProfileId,
            phoneNumber: mobileNumber,
            isd: DEFAULT_ISD,
            isVerified: false,
        });
    }
}

async function InitializeInvestorProfile(userObj: Record<string, any>) {

    // Used In Both Member and User Creation, so keeping it outside the controller for now. Can be moved to a separate service file if needed.

    try {

        let resInvestorProfile = await createInvestorProfile({
            type: INVESTOR_TYPE,
            name: `${userObj.firstName} ${userObj.lastName}`,
            date_of_birth: formatISODate(new Date(userObj.birthday)),
            gender: userObj.gender,
            occupation: userObj.occupation,
            pan: userObj.pan,
            source_of_wealth: userObj.wealthSource,
            income_slab: userObj.annualIncome,
            pep_details: userObj.politicallyExposed,
            ip_address: "",
            tax_status: TAX_STATUS.RESIDENT_INDIVIDUAL,
        })

        if (resInvestorProfile && resInvestorProfile.id) {
           
            await InitializeEmailMaster(resInvestorProfile.id, userObj.email)
            await InitializePhoneNumberMaster(resInvestorProfile.id, userObj.mobileNumber)

            await createProfile({
                investorProfileId: resInvestorProfile.id,
                name: `${userObj.firstName} ${userObj.lastName}`,
                dateOfBirth: new Date(userObj.birthday),
                userType: constants.RELATIONAL_DB_NAMES.USERS,
                userInfo: userObj._id,
                occupation: userObj.occupation,
                pan: userObj.pan,
                riskTolerance: userObj.riskTolerance,
                investingExperience: userObj.investingExperience,
                employmentStatus: userObj.employmentStatus,
                sourceOfWealth: userObj.wealthSource,
                incomeSlab: userObj.annualIncome,
                politicallyExposed: userObj.politicallyExposed,
                investingTimeLine: userObj.investingTimeline,
            })
        }
    } catch (error) {
        logger.error("Error initializing investor profile:", error);
    }
}

const InitializeInvestorProfileMember = async (memberObj: Record<string, any>) => {
    try {
         let resInvestorProfile = await createInvestorProfile({
            type: INVESTOR_TYPE,
            name: `${memberObj.firstName} ${memberObj.lastName}`,
            date_of_birth: formatISODate(new Date(memberObj.birthday)),
            gender: memberObj.gender,
            pan: memberObj.pan,
            ip_address: "",
            guardian_name: memberObj.guardianName,
            guardian_date_of_birth: memberObj.guardianBirthday ? formatISODate(new Date(memberObj.guardianBirthday)) : undefined,
            tax_status: TAX_STATUS.RESIDENT_MINOR,
            guardian_pan: memberObj.guardianPan,
        })


        if (resInvestorProfile && resInvestorProfile.id) {
            await createProfile({
                investorProfileId: resInvestorProfile.id,
                name: `${memberObj.firstName} ${memberObj.lastName}`,
                taxStatus: TAX_STATUS.RESIDENT_MINOR,
                dateOfBirth: new Date(memberObj.birthday),
                userType: constants.RELATIONAL_DB_NAMES.MEMBERS,
                userInfo: memberObj._id,
                pan: memberObj.pan,
                gender: memberObj.gender,
                guardianName: memberObj.guardianName,
                guardianDateOfBirth: memberObj.guardianBirthday,
                guardianPan: memberObj.guardianPan,
            })
        }
        
    } catch (error) {
        logger.error("Error initializing investor profile for member:", error);
    }
}


const TransformUsersToInvestorProfiles = (data: any) => {

    let investors = data.map((val: any) => {

        let userInfoObj = val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS ? {
                id: val._id,
                name: val.name
            } : {
                id: val._id,
                name: val.name
            }

        return {
            ...userInfoObj,
            isMember: val.userType === constants.RELATIONAL_DB_NAMES.MEMBERS,
        }
    })

    return investors;

}

export {  InitializeInvestorProfile, InitializeInvestorProfileMember, TransformUsersToInvestorProfiles }