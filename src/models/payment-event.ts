import { PAYMENT_EVENT_STATE } from '../enums/transaction';
import DB from '../utils/db';
const mongoose = DB.getInstance();
const schema = new mongoose.Schema({
    _id: { type: String, required: true },
    type: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    state: { type: String, default: PAYMENT_EVENT_STATE.PENDING, enum: Object.values(PAYMENT_EVENT_STATE) },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    leaseUntil: Date,
    lastError: String,
}, { timestamps: true });
export default mongoose.model('payment_event_inbox', schema);
