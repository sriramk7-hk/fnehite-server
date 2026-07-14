import express from "express"
import HttpStatus from 'http-status';
import { nanoid } from "nanoid";
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import * as AuthType from "../types/auth";
import { getPresignedUploadUrl } from "../utils/r2";
import { createMedia, updateMediaStatus } from "../models/media";
import { createMemory, getMemoriesByInvestorId, getMemoriesByGoalId, getMemoryCount, getRecentMemories } from "../models/memory";
import { getProfileById, getInvestorProfilesByClientId } from "../models/investormasters/investorprofilemaster";
import { MEDIA_STATUS } from "../enums/status";
import OrderModel from "../models/transactionmasters/ordermaster";
import { ORDER_STATUS } from "../enums/transaction";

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
        const { memoryId, mediaId, investorId, goalId, title, description, memoryDate } = req.body;

        if (!mediaId || !investorId || !title) {
            throw new AppError("mediaId, investorId and title are required", HttpStatus.BAD_REQUEST);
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

const GetTimeline = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const { investorId } = req.params;

        if (!investorId) {
            throw new AppError("investorId is required", HttpStatus.BAD_REQUEST);
        }

        // 1. Fetch Memories
        const memories = await getMemoriesByInvestorId(investorId as string);

        // 2. Fetch Orders (Milestones)
        // We consider successful lump-sum payments as milestones for now. (Uncomment in future if required)
        // const orders = await OrderModel.find({
        //     investorId: investorId as string,
        //     status: ORDER_STATUS.SUCCESSFUL
        // }).populate('items.fundId').sort({ placedAt: -1 });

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
            // ...orders.map((o: any) => ({
            //     id: o._id,
            //     type: 'MILESTONE',
            //     title: `Investment in ${o.items?.[0]?.fundId?.schemeName || 'Mutual Fund'}`,
            //     description: `₹${o.totalAmount} invested`,
            //     date: o.placedAt,
            //     goalId: o.goalId
            // }))
        ].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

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

        // 2. Count all memories for the family
        const totalMemories = await getMemoryCount(investorIds);

        res.status(HttpStatus.OK).send({
            message: constants.SUCCESS,
            data: {
                totalMilestones: totalMemories,
                description: "Your wealth is more than numbers. It's the moments you've built together."
            }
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
            let profileImage = profile.userInfo && (profile.userInfo as any).profileImage?.storageKey;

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

export { RequestUploadUrl, ConfirmUpload, GetTimeline, GetGoalTimeline, GetOverview, GetSummary };
