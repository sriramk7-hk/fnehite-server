import DB from "../utils/db";
import { MEDIA_STATUS } from "../enums/status";
import { MEDIA_TYPE } from "../enums/media";
import paginate from "mongoose-paginate-v2"
import constants from "../constants";

const mongoose = DB.getInstance();

const MediaSchema = new mongoose.Schema({
    storageKey: { type: String, required: true, index: true },
    mediaType: { type: String, enum: Object.values(MEDIA_TYPE), required: true },
    mimeType: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.USERS, required: true, index: true },
    status: { type: String, enum: Object.values(MEDIA_STATUS), default: MEDIA_STATUS.PENDING },
    metadata: { 
        width: { type: Number },
        height: { type: Number },
        size: { type: Number },
        duration: { type: Number },
        originalName: { type: String }
    }
}, { timestamps: true })

MediaSchema.plugin(paginate)

const MediaModal = mongoose.model(constants.RELATIONAL_DB_NAMES.MEDIA, MediaSchema);

export default MediaModal

export const createMedia = async (media: Record<string, any>) => {
    return await MediaModal.create(media);
}

export const getMediaById = async (_id: string) => {
    return await MediaModal.findById(_id);
}

export const updateMediaStatus = async (_id: string, status: string) => {
    return await MediaModal.findByIdAndUpdate(_id, { status }, { new: true });
}

export const deleteOldPendingMedia = async (olderThanHours: number) => {
    const cutoff = new Date();
    cutoff.setHours(cutoff.getHours() - olderThanHours);

    return await MediaModal.deleteMany({
        status: MEDIA_STATUS.PENDING,
        createdAt: { $lt: cutoff }
    });
}
