import { getProfileById } from "../models/investormasters/investorprofilemaster";

// For a record-only minor, the FP-side execution happens on the guardian's investor profile
// while local Orders/Transactions/Holdings are recorded against the minor. For every other
// investor the two ids are the same.
export const resolveExecutionInvestor = async (investorId: string): Promise<{
    recordedInvestor: any;
    executionInvestor: any;
    recordedInvestorId: string;
    executionInvestorId: string;
}> => {
    const recorded = await getProfileById(investorId);
    if (!recorded) throw new Error('INVESTOR_NOT_FOUND');

    if (recorded.recordOnly === true) {
        if (!recorded.guardianInvestorProfileId) {
            throw new Error('RECORD_ONLY_MINOR_MISSING_GUARDIAN');
        }
        const guardian = await getProfileById(String(recorded.guardianInvestorProfileId));
        if (!guardian) throw new Error('GUARDIAN_NOT_FOUND');
        if (!guardian.investorProfileId) throw new Error('GUARDIAN_NOT_ONBOARDED');
        return {
            recordedInvestor: recorded,
            executionInvestor: guardian,
            recordedInvestorId: String(recorded._id),
            executionInvestorId: String(guardian._id),
        };
    }

    return {
        recordedInvestor: recorded,
        executionInvestor: recorded,
        recordedInvestorId: String(recorded._id),
        executionInvestorId: String(recorded._id),
    };
};
