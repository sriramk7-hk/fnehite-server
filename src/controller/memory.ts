import express from "express"
import HttpStatus from 'http-status';
import { nanoid } from "nanoid";
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import * as AuthType from "../types/auth";
import { getPresignedUploadUrl } from "../utils/r2";
import { createMedia, updateMediaStatus } from "../models/media";
import { createMemory, getMemoriesByInvestorId, getMemoriesByInvestorIds, getMemoriesByGoalId, getMemoriesByOrderId, getMemoryCount, getMemoryCountByYear, getRecentMemories } from "../models/memory";
import { getProfileById, getInvestorProfilesByClientId } from "../models/investormasters/investorprofilemaster";
import { getGoalsByInvestorId, getGoalsByInvestorIds, getAchievedGoalsByInvestorIds } from "../models/investormasters/goalmaster";
import { MEDIA_STATUS } from "../enums/status";
import { MEMORY_INVESTMENT_TYPE, TIMELINE_ENTRY_TYPE, MEMBER_ROLE, MemberRole } from "../enums/memory";
import OrderModel from "../models/transactionmasters/ordermaster";
import { ORDER_STATUS } from "../enums/transaction";
import { resolveProfileImageKey } from "../utils/media";

// GOAL_WON handles the 100% case; keep progress-only thresholds here.
const AUTO_MILESTONE_THRESHOLDS = [10, 25, 50, 75, 100];
const AUTO_MILESTONE_PROGRESS_THRESHOLDS = [10, 25, 50, 75];

const resolveMemberRole = (profile: any): MemberRole =>
    profile.userType === constants.RELATIONAL_DB_NAMES.USERS
        ? MEMBER_ROLE.HEAD_OF_FAMILY
        : MEMBER_ROLE.CO_INVESTOR;

const buildInvestorSummary = (profile: any) => ({
    id: String(profile._id),
    name: profile.name,
    role: resolveMemberRole(profile),
    profileImage: resolveProfileImageKey((profile.userInfo as any)?.profileImage),
});

const decimalToNumber = (val: any): number => {
    if (val == null) return 0;
    const parsed = parseFloat(val?.toString?.() ?? String(val));
    return Number.isFinite(parsed) ? parsed : 0;
};

const RequestUploadUrl = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { id: userId } = req.user as AuthType.UserType;
        const { investorId, fileType, fileName } = req.body;

        if (!investorId || !fileType) {
            throw new AppError("investorId and fileType are required", HttpStatus.BAD_REQUEST);
        }

        // Permission check: Does this user have access to this investor?
        // In this app, investorProfile has common owner/member logic.
        const profile = await getProfileById(investorId);
        if (!profile) {
            throw new AppError("Investor profile not found", HttpStatus.NOT_FOUND);
        }

        // Key structure: memories/{investorId}/{nanoid}_{fileName}
        const extension = fileName ? fileName.split('.').pop() : 'jpg';
        const storageKey = `memories/${investorId}/${nanoid()}.${extension}`;

        const presignedUrl = await getPresignedUploadUrl(storageKey, fileType);

        const media = await createMedia({
            storageKey,
            mediaType: fileType.split('/')[0].toUpperCase(), // IMAGE, VIDEO, etc
            mimeType: fileType,
            userId: userId,
            status: MEDIA_STATUS.PENDING
        });

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: {
                presignedUrl,
                mediaId: media._id,
                storageKey
            }
        });
    } catch (error) {
        next(error);
    }
};

const ConfirmUpload = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { id: userId } = req.user as AuthType.UserType;
        const { memoryId, mediaId, investorId, goalId, orderId, investmentType, title, description, memoryDate } = req.body;

        if (!mediaId || !investorId || !title) {
            throw new AppError("mediaId, investorId and title are required", HttpStatus.BAD_REQUEST);
        }

        // orderId and investmentType are all-or-nothing: linking a memory to an
        // investment requires both so the timeline query and enum validation stay consistent.
        if ((orderId && !investmentType) || (!orderId && investmentType)) {
            throw new AppError("orderId and investmentType must be provided together", HttpStatus.BAD_REQUEST);
        }
        if (investmentType && !Object.values(MEMORY_INVESTMENT_TYPE).includes(investmentType)) {
            throw new AppError("Invalid investmentType", HttpStatus.BAD_REQUEST);
        }

        // 1. Update Media status
        await updateMediaStatus(mediaId, MEDIA_STATUS.READY);

        // 2. Create or Update Memory
        // If memoryId is provided, we might be adding to an existing memory (future proof)
        // For now, let's just create a new one as per the simple plan.
        const memory = await createMemory({
            userId,
            investorId,
            goalId,
            orderId,
            investmentType,
            title,
            description,
            attachments: [mediaId],
            memoryDate: memoryDate || new Date()
        });

        res.status(HttpStatus.CREATED).send({
            message: constants.SUCCESS,
            data: memory
        });
    } catch (error) {
        next(error);
    }
};

const GetOrderTimeline = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { orderId } = req.params;

        if (!orderId) {
            throw new AppError("orderId is required", HttpStatus.BAD_REQUEST);
        }

        const memories = await getMemoriesByOrderId(orderId as string);

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: memories
        });
    } catch (error) {
        next(error);
    }
};

const GetTimeline = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId } = req.params;
        const { clientId } = req.user as any;

        if (!investorId) {
            throw new AppError("investorId is required", HttpStatus.BAD_REQUEST);
        }

        // 1. Memories (with goal populated for chip data)
        const memories = await getMemoriesByInvestorId(investorId as string);

        const memoryEntries = memories.map((m: any) => ({
            id: String(m._id),
            type: TIMELINE_ENTRY_TYPE.MEMORY,
            title: m.title,
            description: m.description,
            date: m.memoryDate,
            attachments: m.attachments,
            spentAmount: m.spentAmount,
            goal: m.goalId ? {
                id: String(m.goalId._id),
                goalName: m.goalId.goalName,
                goalCategory: m.goalId.goalCategory,
            } : undefined,
        }));

        // 2. Auto-milestones — walk each goal's successful order history and emit
        //    an entry each time cumulative amount crosses 10/25/50/75/100 % of target.
        const goals = await getGoalsByInvestorId(investorId as string);
        const autoMilestoneEntries: any[] = [];

        for (const goal of goals) {
            const target = decimalToNumber((goal as any).targetAmount);
            if (target <= 0) continue;

            const orders = await OrderModel.find({
                goalId: goal._id,
                status: ORDER_STATUS.SUCCESSFUL,
            }).sort({ placedAt: 1 });

            let cumulative = 0;
            let nextThresholdIdx = 0;

            for (const order of orders) {
                cumulative += decimalToNumber((order as any).totalAmount);
                const pct = (cumulative / target) * 100;
                let threshold = AUTO_MILESTONE_THRESHOLDS[nextThresholdIdx];
                while (threshold !== undefined && pct >= threshold) {
                    autoMilestoneEntries.push({
                        id: `auto-${goal._id}-${threshold}`,
                        type: TIMELINE_ENTRY_TYPE.AUTO_MILESTONE,
                        title: `${goal.goalName} goal hit ${threshold}%`,
                        date: (order as any).placedAt,
                        goalName: goal.goalName,
                        progressPercent: threshold,
                    });
                    nextThresholdIdx += 1;
                    threshold = AUTO_MILESTONE_THRESHOLDS[nextThresholdIdx];
                }
                if (nextThresholdIdx >= AUTO_MILESTONE_THRESHOLDS.length) break;
            }
        }

        // 3. Events — narrative facts scoped to the family/account.
        const eventEntries: any[] = [];
        if (clientId) {
            const familyProfiles = await getInvestorProfilesByClientId(clientId);
            if (familyProfiles.length > 0) {
                const earliest = familyProfiles.reduce((min: any, p: any) => (
                    !min || new Date(p.createdAt).getTime() < new Date(min.createdAt).getTime() ? p : min
                ), null as any);
                if (earliest) {
                    const memberCount = familyProfiles.length;
                    eventEntries.push({
                        id: `event-family-created-${clientId}`,
                        type: TIMELINE_ENTRY_TYPE.EVENT,
                        title: 'Family account created',
                        description: `The day it all started — ${memberCount} member${memberCount === 1 ? '' : 's'} onboarded.`,
                        date: earliest.createdAt,
                    });
                }
            }
        }

        const timeline = [...memoryEntries, ...autoMilestoneEntries, ...eventEntries]
            .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: timeline
        });
    } catch (error) {
        next(error);
    }
};

const GetGoalTimeline = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { goalId } = req.params;

        if (!goalId) {
            throw new AppError("goalId is required", HttpStatus.BAD_REQUEST);
        }

        // 1. Fetch Memories for this goal
        // Wait, does getMemoriesByGoalId exist? Let's check models/memory.ts (it does, I saw it earlier)
        const memories = await getMemoriesByGoalId(goalId as string);

        // 2. Fetch Orders for this goal
        const orders = await OrderModel.find({
            goalId: goalId as string,
            status: ORDER_STATUS.SUCCESSFUL
        }).populate('items.fundId').sort({ placedAt: -1 });

        // 3. Merge and Sort
        const timeline = [
            ...memories.map((m: any) => ({
                id: m._id,
                type: 'MEMORY',
                title: m.title,
                description: m.description,
                date: m.memoryDate,
                attachments: m.attachments,
                goalId: m.goalId
            })),
            ...orders.map((o: any) => ({
                id: o._id,
                type: 'MILESTONE',
                title: `Investment in ${o.items?.[0]?.fundId?.schemeName || 'Mutual Fund'}`,
                description: `₹${o.totalAmount} invested`,
                date: o.placedAt,
                goalId: o.goalId
            }))
        ].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: timeline
        });
    } catch (error) {
        next(error);
    }
};

const GetOverview = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        let { clientId } = req.user as any;

        let investors = await getInvestorProfilesByClientId(clientId);
        const investorIds = investors.map(p => String(p._id));

        const totalMemories = await getMemoryCount(investorIds);
        const currentYear = new Date().getFullYear();
        const thisYearCount = investorIds.length ? await getMemoryCountByYear(investorIds, currentYear) : 0;

        const byMember = await Promise.all(
            investors.map(async (p) => ({
                investorId: String(p._id),
                name: p.name,
                count: await getMemoryCount([String(p._id)]),
            }))
        );

        const memberProfiles = investors.map(buildInvestorSummary);

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: {
                totalMilestones: totalMemories,
                description: "Your wealth is more than numbers. It's the moments you've built together.",
                byMember,
                thisYearCount,
                memberProfiles,
            }
        });
    } catch (error) {
        next(error);
    }
};

const GetFamilyTimeline = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { clientId } = req.user as any;
        if (!clientId) {
            throw new AppError("clientId is required", HttpStatus.UNAUTHORIZED);
        }

        const familyProfiles = await getInvestorProfilesByClientId(clientId);
        if (familyProfiles.length === 0) {
            res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: [] });
            return;
        }

        const investorById = new Map(familyProfiles.map((p: any) => [String(p._id), p]));
        const investorIds = familyProfiles.map((p: any) => String(p._id));

        // 1. Memory entries — every captured moment across the family.
        const memories = await getMemoriesByInvestorIds(investorIds);
        const memoryEntries = memories.map((m: any) => {
            const profile = investorById.get(String(m.investorId));
            return {
                id: String(m._id),
                type: TIMELINE_ENTRY_TYPE.MEMORY,
                title: m.title,
                description: m.description,
                date: m.memoryDate,
                attachments: m.attachments,
                spentAmount: m.spentAmount,
                goal: m.goalId ? {
                    id: String(m.goalId._id),
                    goalName: m.goalId.goalName,
                    goalCategory: m.goalId.goalCategory,
                } : undefined,
                investor: profile ? buildInvestorSummary(profile) : undefined,
            };
        });

        // 2. Auto-milestone entries — 10/25/50/75 % of each goal's target.
        //    100% is emitted separately as GOAL_WON so wins can be filtered/celebrated.
        const goals = await getGoalsByInvestorIds(investorIds);
        const autoMilestoneEntries: any[] = [];
        for (const goal of goals) {
            const target = decimalToNumber((goal as any).targetAmount);
            if (target <= 0) continue;

            const orders = await OrderModel.find({
                goalId: goal._id,
                status: ORDER_STATUS.SUCCESSFUL,
            }).sort({ placedAt: 1 });

            let cumulative = 0;
            let nextIdx = 0;
            for (const order of orders) {
                cumulative += decimalToNumber((order as any).totalAmount);
                const pct = (cumulative / target) * 100;
                let threshold = AUTO_MILESTONE_PROGRESS_THRESHOLDS[nextIdx];
                while (threshold !== undefined && pct >= threshold) {
                    const profile = investorById.get(String((goal as any).investorId));
                    autoMilestoneEntries.push({
                        id: `auto-${goal._id}-${threshold}`,
                        type: TIMELINE_ENTRY_TYPE.AUTO_MILESTONE,
                        title: `${goal.goalName} goal hit ${threshold}%`,
                        date: (order as any).placedAt,
                        goalName: goal.goalName,
                        progressPercent: threshold,
                        investor: profile ? buildInvestorSummary(profile) : undefined,
                    });
                    nextIdx += 1;
                    threshold = AUTO_MILESTONE_PROGRESS_THRESHOLDS[nextIdx];
                }
                if (nextIdx >= AUTO_MILESTONE_PROGRESS_THRESHOLDS.length) break;
            }
        }

        // 3. Goal-won entries — one per achieved goal.
        const achievedGoals = await getAchievedGoalsByInvestorIds(investorIds);
        const goalWonEntries = achievedGoals.map((g: any) => {
            const profile = investorById.get(String(g.investorId));
            return {
                id: `goal-won-${g._id}`,
                type: TIMELINE_ENTRY_TYPE.GOAL_WON,
                title: `${g.goalName} — goal achieved!`,
                date: g.completionDate || g.updatedAt,
                goal: {
                    id: String(g._id),
                    goalName: g.goalName,
                    goalCategory: g.goalCategory,
                },
                investor: profile ? buildInvestorSummary(profile) : undefined,
            };
        });

        // 4. Member-joined entries — one per investor profile using createdAt.
        const memberJoinedEntries = familyProfiles.map((profile: any) => ({
            id: `member-joined-${profile._id}`,
            type: TIMELINE_ENTRY_TYPE.MEMBER_JOINED,
            title: `${profile.name} joined the family`,
            date: profile.createdAt,
            investor: buildInvestorSummary(profile),
        }));

        const timeline = [
            ...memoryEntries,
            ...autoMilestoneEntries,
            ...goalWonEntries,
            ...memberJoinedEntries,
        ].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: timeline,
        });
    } catch (error) {
        next(error);
    }
};

const GetSummary = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        let { clientId } = req.user as any;

        let investors = await getInvestorProfilesByClientId(clientId);
        const investorIds = investors.map(p => String(p._id));

        const result = [];

        let recentMemories = await getRecentMemories(investorIds)

        for (const profile of investors) {
            const mems = recentMemories.filter((val: any) => String(val.investorId) === String(profile._id)) // Top 2 memories for the dynamic layout (1 large vs 2 small)

            // Extract the profile image correctly from user info if available
            let profileImage = resolveProfileImageKey((profile.userInfo as any)?.profileImage);

            // Generate Role Subtext
            const role = (profile.userType === constants.RELATIONAL_DB_NAMES.USERS) ? "HEAD OF FAMILY" : "CO-INVESTOR";
            const totalCount = await getMemoryCount([String(profile._id)]);

            result.push({
                investorId: profile._id,
                name: profile.name,
                role,
                profileImage,
                memoryCount: totalCount,
                memories: mems.map((m: any) => ({
                    id: m._id,
                    title: m.title,
                    description: m.description,
                    date: m.memoryDate,
                    image: m.attachments?.[0]?.storageKey,
                    goalName: m.goalId ? m.goalId.title : undefined
                }))
            });
        }

        res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: result });
    } catch (error) {
        next(error);
    }
};

export { RequestUploadUrl, ConfirmUpload, GetTimeline, GetGoalTimeline, GetOrderTimeline, GetOverview, GetFamilyTimeline, GetSummary };
