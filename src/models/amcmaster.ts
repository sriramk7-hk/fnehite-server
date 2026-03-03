import DB from "../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../constants";
import { logger } from "../utils/logger"
import { AMCS } from "../preload/amc"

const mongoose = DB.getInstance();

const AMCSchema = new mongoose.Schema({
    name: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    image: { type: String, required: true },
    code: { type: String, required: true, unique: true },
}, { timestamps: true })

AMCSchema.plugin(paginate)

const AMCModal = mongoose.model(constants.RELATIONAL_DB_NAMES.AMCS, AMCSchema);
export default AMCModal


export async function AddPreloadedAMCs() {
    try {
        for (const amc of AMCS) {
            const existing = await AMCModal.findOne({ code: amc.code });
            if (!existing) {
                await AMCModal.create({
                    name: amc.name,
                    image: amc.image,
                    isActive: amc.active,
                    code: amc.code,
                });
            }
        }
    } catch (error) {
        logger.error("Error adding preloaded AMCs:", error);
    }
}