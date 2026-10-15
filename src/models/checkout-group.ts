import { CHECKOUT_GROUP_KIND, CHECKOUT_GROUP_STATE } from '../enums/transaction';
import DB from '../utils/db';
const mongoose = DB.getInstance();
const schema = new mongoose.Schema({
    _id: { type: String, required: true },
    investorId: { type: mongoose.Schema.Types.ObjectId, required: true },
    executionInvestorId: mongoose.Schema.Types.ObjectId,
    operationId: String,
    kind: { type: String, enum: Object.values(CHECKOUT_GROUP_KIND), required: true },
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
    providerResponse: mongoose.Schema.Types.Mixed,
    acceptedAt: Date,
    acceptedOrderIds: [String],
    state: { type: String, enum: Object.values(CHECKOUT_GROUP_STATE), default: CHECKOUT_GROUP_STATE.CREATING },
    goalId: mongoose.Schema.Types.ObjectId,
}, { timestamps: true });
export default mongoose.model('checkout_groups', schema);
