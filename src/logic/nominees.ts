import HttpStatus from "http-status";
import { AppError } from "../utils/error-handler";
import { logger } from "../utils/logger";
import { formatISODate, isMinor as isMinorFromDob } from "../utils/util";
import { getProfileById } from "../models/investormasters/investorprofilemaster";
import relatedPartiesModal, {
    createRelatedPartiesMaster,
    getRelatedPartyById,
    getRelatedPartiesByInvestorProfile,
    updateRelatedPartyById,
} from "../models/investormasters/relatedparties";
import {
    createRelatedParties,
    updateRelatedParties,
} from "../utils/investment/related-parties";
import {
    getInvestmentAccountByInvestorProfile,
    updateInvestmentAccountMaster,
} from "../models/investormasters/investmentaccountmaster";
import { updateMfInvestmentAccount } from "../utils/investment/mf-investment-accounts";
import { InitializeMfInvestmentAccountIfNotPresent } from "./bank-accounts";

type Slot = 1 | 2 | 3;

type NomineePayload = {
    name: string;
    relationship: string;
    dateOfBirth: string | Date;
    pan?: string;
    email?: string;
    mobileNumber?: string;
    idType?: string;
    addressSameAsSelf?: boolean;
    guardianName?: string;
    guardianPan?: string;
    slot: Slot;
    allocationPercentage: number;
};

const slotFieldPair = (slot: Slot) => ({
    localIdField: `nominee${slot}RelatedPartyId` as const,
    localPctField: `nominee${slot}AllocationPercentage` as const,
    fpIdField: `nominee${slot}` as const,
    fpPctField: `nominee${slot}_allocation_percentage` as const,
});

async function loadFolioSlots(investorProfileIdDb: string) {
    const investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileIdDb);
    return investmentAccount;
}

/**
 * Which slot (if any) is currently occupied by this nominee?
 */
function findSlotForNominee(folioDefaults: any, relatedPartyFpId: string): Slot | null {
    if (!folioDefaults) return null;
    if (folioDefaults.nominee1RelatedPartyId === relatedPartyFpId) return 1;
    if (folioDefaults.nominee2RelatedPartyId === relatedPartyFpId) return 2;
    if (folioDefaults.nominee3RelatedPartyId === relatedPartyFpId) return 3;
    return null;
}

/**
 * Compute the resulting allocation total across slots 1/2/3 after applying
 * an incoming (slot, percentage) tuple. Slots referencing inactive nominees
 * are treated as empty (0).
 */
async function computeResultingAllocationTotal(
    folioDefaults: any,
    incomingSlot: Slot,
    incomingPct: number,
    activeNomineeFpIds: Set<string>
) {
    const values: Record<Slot, number> = { 1: 0, 2: 0, 3: 0 };
    (["1", "2", "3"] as const).forEach((s) => {
        const slot = Number(s) as Slot;
        const idField = `nominee${slot}RelatedPartyId`;
        const pctField = `nominee${slot}AllocationPercentage`;
        const id = folioDefaults?.[idField];
        const pct = folioDefaults?.[pctField];
        if (id && activeNomineeFpIds.has(id) && typeof pct === "number") {
            values[slot] = pct;
        }
    });
    values[incomingSlot] = incomingPct;
    return values[1] + values[2] + values[3];
}

/**
 * Assign a related party to a folio slot both locally and on FP.
 * Handles slot validation and 100% allocation enforcement.
 *
 * @param opts.previousSlot - the slot this nominee was previously in (if editing);
 *                            that slot is treated as available.
 */
export async function AssignNomineeToFolio(opts: {
    investorProfileIdDb: string;
    investorProfileFpId: string;
    slot: Slot;
    relatedPartyMasterId: string;
    allocationPercentage: number;
    previousSlot?: Slot | null;
}) {
    const { investorProfileIdDb, investorProfileFpId, slot, relatedPartyMasterId, allocationPercentage, previousSlot } = opts;

    if (![1, 2, 3].includes(slot)) {
        throw new AppError("Slot must be 1, 2 or 3.", HttpStatus.BAD_REQUEST);
    }

    const relatedParty = await getRelatedPartyById(relatedPartyMasterId);
    if (!relatedParty || !relatedParty.relatedPartyId) {
        throw new AppError("Nominee not found or not synced with third-party.", HttpStatus.NOT_FOUND);
    }

    await InitializeMfInvestmentAccountIfNotPresent(investorProfileFpId, investorProfileIdDb);
    const investmentAccount = await loadFolioSlots(investorProfileIdDb);
    if (!investmentAccount) {
        throw new AppError("Investment account not initialized.", HttpStatus.PRECONDITION_FAILED);
    }

    const folioDefaults: any = investmentAccount.folioDefaults ?? {};

    // Slot availability check
    const occupantField = `nominee${slot}RelatedPartyId` as const;
    const occupantFpId: string | undefined = folioDefaults[occupantField];
    if (occupantFpId && occupantFpId !== relatedParty.relatedPartyId) {
        // Occupied by a different nominee. Only allowed if occupant is inactive.
        const occupantLocal = await relatedPartiesModal.findOne({ relatedPartyId: occupantFpId });
        if (occupantLocal && occupantLocal.isActive !== false) {
            throw new AppError(`Slot ${slot} is already assigned to an active nominee.`, HttpStatus.BAD_REQUEST);
        }
    }

    // If the nominee currently occupies a different slot, virtually vacate it before the sum check
    const workingDefaults = { ...folioDefaults };
    if (previousSlot && previousSlot !== slot) {
        workingDefaults[`nominee${previousSlot}RelatedPartyId`] = undefined;
        workingDefaults[`nominee${previousSlot}AllocationPercentage`] = undefined;
    }
    if (workingDefaults[occupantField] === relatedParty.relatedPartyId) {
        // being reassigned to same slot — clear so it's not double-counted before we add
        workingDefaults[occupantField] = undefined;
        workingDefaults[`nominee${slot}AllocationPercentage`] = undefined;
    }

    const activeNominees = await getRelatedPartiesByInvestorProfile(investorProfileIdDb);
    const activeFpIds = new Set(
        activeNominees
            .filter((n) => n.isActive !== false && !!n.relatedPartyId && String(n._id) !== String(relatedPartyMasterId))
            .map((n) => n.relatedPartyId as string)
    );
    activeFpIds.add(relatedParty.relatedPartyId); // the one we are about to assign

    const total = await computeResultingAllocationTotal(workingDefaults, slot, allocationPercentage, activeFpIds);
    if (total !== 100) {
        throw new AppError(
            `Allocation across active nominees must sum to 100. Current resulting sum: ${total}.`,
            HttpStatus.BAD_REQUEST
        );
    }

    // Build local update
    const localUpdate: any = { ...folioDefaults };
    if (previousSlot && previousSlot !== slot) {
        localUpdate[`nominee${previousSlot}RelatedPartyId`] = undefined;
        localUpdate[`nominee${previousSlot}AllocationPercentage`] = undefined;
    }
    localUpdate[`nominee${slot}RelatedPartyId`] = relatedParty.relatedPartyId;
    localUpdate[`nominee${slot}AllocationPercentage`] = allocationPercentage;

    await updateInvestmentAccountMaster(String(investmentAccount._id), { folioDefaults: localUpdate });

    // Build FP update
    const fpFolioDefaults: Record<string, any> = {
        [`nominee${slot}`]: relatedParty.relatedPartyId,
        [`nominee${slot}_allocation_percentage`]: allocationPercentage,
    };
    if (previousSlot && previousSlot !== slot) {
        fpFolioDefaults[`nominee${previousSlot}`] = null;
        fpFolioDefaults[`nominee${previousSlot}_allocation_percentage`] = null;
    }

    await updateMfInvestmentAccount(investmentAccount.investaccountMasterId || "", {
        folio_defaults: fpFolioDefaults,
    });
}

/**
 * Create a nominee: FP related_party -> local mirror -> assign to folio slot.
 */
export async function CreateNomineeForInvestor(investorProfileIdDb: string, payload: NomineePayload) {
    const profile = await getProfileById(investorProfileIdDb);
    if (!profile || !profile.investorProfileId) {
        throw new AppError("Investor profile not found.", HttpStatus.NOT_FOUND);
    }

    const dob = new Date(payload.dateOfBirth);
    const derivedIsMinor = isMinorFromDob(dob);

    if (derivedIsMinor) {
        if (!payload.guardianName || !payload.guardianPan) {
            throw new AppError("Guardian name and PAN are required for a minor nominee.", HttpStatus.BAD_REQUEST);
        }
    } else {
        if (!payload.pan) {
            throw new AppError("PAN is required for an adult nominee.", HttpStatus.BAD_REQUEST);
        }
    }

    // 1. Create on FP
    const fpPayload: Record<string, any> = {
        profile: profile.investorProfileId,
        name: payload.name,
        relationship: payload.relationship,
        date_of_birth: formatISODate(dob),
    };
    if (derivedIsMinor) {
        fpPayload.guardian_name = payload.guardianName;
        fpPayload.guardian_pan = payload.guardianPan;
    } else {
        fpPayload.pan = payload.pan;
    }

    const resRelatedParty = await createRelatedParties(fpPayload);
    if (!resRelatedParty || !resRelatedParty.id) {
        throw new AppError("Failed to create nominee on third-party.", HttpStatus.BAD_GATEWAY);
    }

    // 2. Mirror locally
    const localNominee = await createRelatedPartiesMaster({
        relatedPartyId: resRelatedParty.id,
        investorProfileId: investorProfileIdDb,
        name: payload.name,
        relationship: payload.relationship,
        dateOfBirth: dob,
        pan: derivedIsMinor ? undefined : payload.pan,
        guardianName: derivedIsMinor ? payload.guardianName : undefined,
        guardianPan: derivedIsMinor ? payload.guardianPan : undefined,
        email: payload.email,
        mobileNumber: payload.mobileNumber,
        idType: payload.idType,
        addressSameAsSelf: payload.addressSameAsSelf,
        isMinor: derivedIsMinor,
        isActive: true,
    });

    // 3. Assign to folio slot
    try {
        await AssignNomineeToFolio({
            investorProfileIdDb,
            investorProfileFpId: profile.investorProfileId,
            slot: payload.slot,
            relatedPartyMasterId: String(localNominee._id),
            allocationPercentage: payload.allocationPercentage,
        });
    } catch (err) {
        logger.error("Nominee created but slot assignment failed. Nominee remains unassigned.", err);
        throw err;
    }

    return localNominee;
}

/**
 * Update a nominee: only slot and allocationPercentage (and later email/phone/address) are mutable.
 */
export async function UpdateNomineeForInvestor(nomineeMasterId: string, updates: {
    slot?: Slot;
    allocationPercentage?: number;
    email?: string;
    mobileNumber?: string;
}) {
    const local = await getRelatedPartyById(nomineeMasterId);
    if (!local) throw new AppError("Nominee not found.", HttpStatus.NOT_FOUND);
    if (local.isActive === false) throw new AppError("Nominee is deactivated. Reactivate before updating.", HttpStatus.BAD_REQUEST);

    const investorProfileIdDb = String(local.investorProfileId);
    const profile = await getProfileById(investorProfileIdDb);
    if (!profile || !profile.investorProfileId) throw new AppError("Investor profile not found.", HttpStatus.NOT_FOUND);

    // Local update for the mutable, non-FP-immutable fields
    const localPatch: Record<string, any> = {};
    if (updates.email !== undefined) localPatch.email = updates.email;
    if (updates.mobileNumber !== undefined) localPatch.mobileNumber = updates.mobileNumber;

    if (Object.keys(localPatch).length > 0) {
        await updateRelatedPartyById(nomineeMasterId, localPatch);
        // FP PATCH for "upcoming" fields — FP may reject these until GA; wrap best-effort.
        try {
            const fpPatch: Record<string, any> = { id: local.relatedPartyId };
            if (updates.email !== undefined) fpPatch.email_address = updates.email;
            if (updates.mobileNumber !== undefined) fpPatch.phone_number = { isd: "+91", number: updates.mobileNumber };
            await updateRelatedParties(fpPatch);
        } catch (err) {
            logger.warn("FP PATCH for related_party contact fields failed (may be pre-GA).");
        }
    }

    if (updates.slot !== undefined || updates.allocationPercentage !== undefined) {
        const investmentAccount = await loadFolioSlots(investorProfileIdDb);
        const currentSlot = investmentAccount
            ? findSlotForNominee(investmentAccount.folioDefaults, local.relatedPartyId || "")
            : null;

        const targetSlot = (updates.slot ?? currentSlot) as Slot | null;
        if (!targetSlot) throw new AppError("Slot is required for a nominee not yet assigned.", HttpStatus.BAD_REQUEST);

        const targetPct = updates.allocationPercentage
            ?? (investmentAccount?.folioDefaults as any)?.[`nominee${currentSlot}AllocationPercentage`];
        if (targetPct === undefined || targetPct === null) {
            throw new AppError("Allocation percentage is required.", HttpStatus.BAD_REQUEST);
        }

        await AssignNomineeToFolio({
            investorProfileIdDb,
            investorProfileFpId: profile.investorProfileId,
            slot: targetSlot,
            relatedPartyMasterId: nomineeMasterId,
            allocationPercentage: targetPct,
            previousSlot: currentSlot,
        });
    }

    return await getRelatedPartyById(nomineeMasterId);
}

/**
 * Deactivate a nominee: soft-delete locally + clear its slot on the investment account
 * (both local folioDefaults and FP folio_defaults). Remaining allocations may no longer
 * sum to 100 — the user must rebalance via a subsequent edit.
 */
export async function DeactivateNomineeById(nomineeMasterId: string) {
    const local = await getRelatedPartyById(nomineeMasterId);
    if (!local) throw new AppError("Nominee not found.", HttpStatus.NOT_FOUND);

    const investorProfileIdDb = String(local.investorProfileId);
    const investmentAccount = await loadFolioSlots(investorProfileIdDb);

    if (investmentAccount && local.relatedPartyId) {
        const occupiedSlot = findSlotForNominee(investmentAccount.folioDefaults, local.relatedPartyId);
        if (occupiedSlot) {
            const newFolioDefaults: any = { ...(investmentAccount.folioDefaults as any) };
            newFolioDefaults[`nominee${occupiedSlot}RelatedPartyId`] = undefined;
            newFolioDefaults[`nominee${occupiedSlot}AllocationPercentage`] = undefined;
            await updateInvestmentAccountMaster(String(investmentAccount._id), { folioDefaults: newFolioDefaults });

            try {
                await updateMfInvestmentAccount(investmentAccount.investaccountMasterId || "", {
                    folio_defaults: {
                        [`nominee${occupiedSlot}`]: null,
                        [`nominee${occupiedSlot}_allocation_percentage`]: null,
                    },
                });
            } catch (err) {
                logger.error("Failed to clear nominee slot on FP; local slot cleared.", err);
            }
        }
    }

    return await updateRelatedPartyById(nomineeMasterId, { isActive: false });
}

export async function ListNomineesForInvestor(investorProfileIdDb: string) {
    const nominees = await getRelatedPartiesByInvestorProfile(investorProfileIdDb);
    const investmentAccount = await loadFolioSlots(investorProfileIdDb);
    const folioDefaults: any = investmentAccount?.folioDefaults ?? {};

    return nominees.map((n) => {
        const fpId = n.relatedPartyId || "";
        const slot = findSlotForNominee(folioDefaults, fpId);
        const allocationPercentage = slot ? folioDefaults[`nominee${slot}AllocationPercentage`] : null;
        return {
            _id: n._id,
            relatedPartyId: fpId,
            name: n.name,
            relationship: n.relationship,
            dateOfBirth: n.dateOfBirth,
            pan: n.pan,
            guardianName: n.guardianName,
            guardianPan: n.guardianPan,
            email: n.email,
            mobileNumber: n.mobileNumber,
            idType: n.idType,
            addressSameAsSelf: n.addressSameAsSelf,
            isMinor: n.isMinor,
            isActive: n.isActive,
            slot,
            allocationPercentage,
        };
    });
}
