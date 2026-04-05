import { deleteOldPendingMedia } from "../models/media";
import { logger } from "../utils/logger";

/**
 * Deletes media records that have been in 'PENDING' status for more than 24 hours.
 * This keeps the database clean and avoids orphaned registry entries from failed uploads.
 */
export async function cleanupPendingMedia() {
    try {
        const result = await deleteOldPendingMedia(24);
        if (result.deletedCount > 0) {
            logger.info(`Cleaned up ${result.deletedCount} pending media records.`);
        }
    } catch (err) {
        logger.error("Error during media cleanup job:", err);
    }
}
