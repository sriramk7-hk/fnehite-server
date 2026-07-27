import { createInvestorProfile } from "../utils/investment/investor-profile";
import { formatISODate } from "../utils/util";
import { createEmailAddress } from "../utils/investment/email-addresses";
import { createPhoneNumber } from "../utils/investment/phone-numbers";
import { DEFAULT_ISD, NATURE_OF_ADDRESS } from "../enums/investormasters";
import { createProfile } from "../models/investormasters/investorprofilemaster";
import { createEmailMaster } from "../models/investormasters/emailmaster";
import { createPhoneNumberMaster } from "../models/investormasters/phonenumbermaster";
import { createAddress } from "../utils/investment/addresses";
import addressMasterModal, { createAddressesMaster } from "../models/investormasters/addressmaster";
import DB from "../utils/db";
import constants from "../constants";
import { INVESTOR_TYPE, TAX_STATUS } from "../enums/investormasters";
import { logger } from "../utils/logger";
import fintechPrimitives from "../constants/fintech-primitives";
import { createRelatedParties } from "../utils/investment/related-parties";
import { createRelatedPartiesMaster } from "../models/investormasters/relatedparties";
import { SyncFolioDefaults } from "./investor-logic";

async function InitializeRelatedParties(investorProfileId: string, investorProfileIdDb: string, relatedPartyObj: any) {
    try {
        let resRelatedParty = await createRelatedParties({
            profile: investorProfileId,
            name: relatedPartyObj.name,
            relationship: relatedPartyObj.relationship,
            date_of_birth: formatISODate(relatedPartyObj.dateOfBirth),
            pan: relatedPartyObj.pan,
        })

        if (resRelatedParty && resRelatedParty.id) {
            let relatedPartyLocalData = await createRelatedPartiesMaster({
                relatedPartyId: resRelatedParty.id,
                investorProfileId: investorProfileIdDb,
                name: relatedPartyObj.name,
                relationship: relatedPartyObj.relationship,
                dateOfBirth: relatedPartyObj.dateOfBirth,
                pan: relatedPartyObj.pan,
            });

            return relatedPartyLocalData;
        }
    } catch (error: any) {
        logger.error("Error initializing related party:", error.response?.data || error.message);
    }

    return null;
}

async function InitializeAddressMaster(investorProfileId: string, investorProfileIdDb: string, addressObj: any) {
    try {
        const natureOfAddress = addressObj.natureOfAddress?.trim() || NATURE_OF_ADDRESS.RESIDENTIAL;

        let resAddress = await createAddress({
            profile: investorProfileId,
            line1: addressObj.addressLine1,
            line2: addressObj.addressLine2,
            country: addressObj.countryCode,
            postal_code: addressObj.postalCode,
            nature: natureOfAddress
        })

        if (resAddress && resAddress.id) {
            const profileObjectId = DB.getObjectId(investorProfileIdDb);
            const existingCount = await addressMasterModal.countDocuments({ investorProfileId: profileObjectId });
            const requestedPrimary = addressObj.isPrimary === true || addressObj.isPrimary === "true";
            const isPrimary = requestedPrimary || existingCount === 0;

            if (isPrimary && existingCount > 0) {
                await addressMasterModal.updateMany(
                    { investorProfileId: profileObjectId },
                    { $set: { isPrimary: false } }
                );
            }

            let address = await createAddressesMaster({
                addressMasterId: resAddress.id,
                investorProfileId: investorProfileIdDb,
                addressLine1: addressObj.addressLine1,
                addressLine2: addressObj.addressLine2,
                city: addressObj.city,
                state: addressObj.state,
                country: addressObj.country,
                countryCode: addressObj.countryCode,
                postalCode: addressObj.postalCode,
                natureOfAddress,
                isVerified: false,
                isPrimary,
            });

            await SyncFolioDefaults(investorProfileIdDb);

            return address;
        }
    } catch (error: any) {
        logger.error("Error initializing address master:", error.response?.data || error.message);
    }

    return null;
}

async function InitializeEmailMaster(investorProfileId: string, investorProfileIdDb: string, email: string) {
    let resEmailAddress = await createEmailAddress({
        profile: investorProfileId,
        email: email
    })

    if (resEmailAddress && resEmailAddress.id) {
        let emailObj = await createEmailMaster({
            emailMasterId: resEmailAddress.id,
            investorProfileId: investorProfileIdDb,
            email: email,
            isVerified: false,
        });

        await SyncFolioDefaults(investorProfileIdDb);

        return emailObj;
    }

}

async function InitializePhoneNumberMaster(investorProfileId: string, investorProfileIdDb: string, mobileNumber: string) {
    let resPhoneNumber = await createPhoneNumber({
        profile: investorProfileId,
        isd: DEFAULT_ISD,
        number: mobileNumber
    })

    if (resPhoneNumber && resPhoneNumber.id) {
        let phoneNumberObj = await createPhoneNumberMaster({
            phoneNumberMasterId: resPhoneNumber.id,
            investorProfileId: investorProfileIdDb,
            phoneNumber: mobileNumber,
            isd: DEFAULT_ISD,
            isVerified: false,
        });

        await SyncFolioDefaults(investorProfileIdDb);

        return phoneNumberObj;
    }
}

async function InitializeInvestorProfile(userObj: Record<string, any>, isMember?: boolean) {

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
            country_of_birth: fintechPrimitives.INDIA_ANSI_CODE,
            first_tax_residency: {
                country: fintechPrimitives.INDIA_ANSI_CODE,
                taxid_type: "pan",
                taxid_number: userObj.pan
            }
        })

        if (resInvestorProfile && resInvestorProfile.id) {

            let investorprofile = await createProfile({
                investorProfileId: resInvestorProfile.id,
                name: `${userObj.firstName} ${userObj.lastName}`,
                dateOfBirth: new Date(userObj.birthday),
                userType: isMember ? constants.RELATIONAL_DB_NAMES.MEMBERS : constants.RELATIONAL_DB_NAMES.USERS,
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

            await InitializeEmailMaster(resInvestorProfile.id, String(investorprofile._id), userObj.email)
            await InitializePhoneNumberMaster(resInvestorProfile.id, String(investorprofile._id), userObj.mobileNumber)
        }
    } catch (error) {
        logger.error("Error initializing investor profile:", error);
    }
}

const InitializeInvestorProfileMinorMember = async (memberObj: Record<string, any>, nomineeObj?: Record<string, any>) => {
    try {
        let resInvestorProfile = await createInvestorProfile({
            type: INVESTOR_TYPE,
            name: `${memberObj.firstName} ${memberObj.lastName}`,
            date_of_birth: formatISODate(new Date(memberObj.birthday)),
            gender: memberObj.gender,
            pan: memberObj.pan,
            ip_address: "",

            tax_status: TAX_STATUS.RESIDENT_MINOR,

            guardian_name: memberObj.guardianName,
            guardian_date_of_birth: memberObj.guardianBirthday ? formatISODate(new Date(memberObj.guardianBirthday)) : undefined,
            guardian_pan: memberObj.guardianPan,
        })


        if (resInvestorProfile && resInvestorProfile.id) {
            let investorprofile = await createProfile({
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

            // TO BE IMPLEMENTATED IN FUTURE

            // if (nomineeObj) {
            //     await InitializeRelatedParties(resInvestorProfile.id, String(investorprofile._id), {
            //         name: nomineeObj.name,
            //         relationship: nomineeObj.relationship,
            //         dateOfBirth: nomineeObj.dateOfBirth,
            //         pan: nomineeObj.pan
            //     })
            // }
        }

    } catch (error) {
        logger.error("Error initializing investor profile for member:", error);
    }
}




export { InitializeInvestorProfile, InitializeInvestorProfileMinorMember, InitializeAddressMaster, InitializeEmailMaster, InitializePhoneNumberMaster }