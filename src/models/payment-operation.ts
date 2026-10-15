import { PAYMENT_OPERATION_STATE } from '../enums/transaction';
import DB from '../utils/db';

const mongoose = DB.getInstance();
// _id provides atomic uniqueness without requiring a migration on historical collections.
const schema = new mongoose.Schema({
    _id: { type: String, required: true },
    fingerprint: String,
    requestBody: mongoose.Schema.Types.Mixed,
    route: String,
    userId: String,
    sourceReference: String,
    state: { type: String, enum: Object.values(PAYMENT_OPERATION_STATE), default: PAYMENT_OPERATION_STATE.RUNNING },
    leaseUntil: Date,
    result: mongoose.Schema.Types.Mixed,
    statusCode: Number,
    providerResponse: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

export default mongoose.model('payment_operations', schema);
