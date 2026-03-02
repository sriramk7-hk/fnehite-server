import DB from "../utils/db";
import paginate from "mongoose-paginate-v2"

const mongoose = DB.getInstance();

const AMCSchema = new mongoose.Schema({
    name: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    image: { type: String, required: true },
    code: { type: String, required: true }
}, { timestamps: true })

AMCSchema.plugin(paginate)

const AMCModal = mongoose.model(constants.RELATIONAL_DB_NAMES.AMC, AMCSchema);
export default AMCModal