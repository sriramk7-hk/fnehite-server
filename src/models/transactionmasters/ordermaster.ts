import DB from "../../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../../constants";
import { logger } from "../../utils/logger"
import { ORDER_TYPE, MF_PURCHASES_STATUS, ORDER_STATUS } from "../../enums/transaction";
import { SIP_FREQUENCY } from "../../enums/funds";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const OrderSchema = new mongoose.Schema({
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
    orderType: { type: String, enum: Object.values(ORDER_TYPE) },
    bundleId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, default: null },
    totalAmount: { type: mongoose.Schema.Types.Decimal128 },
    status: { type: String, enum: Object.values(ORDER_STATUS) },
    sipDetails: {
        frequency: { type: String, enum: Object.values(SIP_FREQUENCY) },
        installmentDay: { type: Number },
        startDate: { type: Date },
        endDate: { type: Date },
        totalInstallments: { type: Number },
        mandateId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.MANDATES } // Link to the authorized eNACH/UPI mandate
    },
    redemptionDetails: {
        requestedUnits: { type: mongoose.Schema.Types.Decimal128 },
        requestedAmount: { type: mongoose.Schema.Types.Decimal128 },
    },
    items: [{
        fundId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS },
        amount: { type: mongoose.Schema.Types.Decimal128 },
        weightage: { type: mongoose.Schema.Types.Decimal128 },
        unitsToRedeem: { type: mongoose.Schema.Types.Decimal128 },
        amountToRedeem: { type: mongoose.Schema.Types.Decimal128 },
        status: { type: String, enum: Object.values(MF_PURCHASES_STATUS) }
    }],
    paymentId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.PAYMENTS },
    placedAt: { type: Date, default: Date.now }
}, { timestamps: true })

OrderSchema.plugin(paginate)

const OrderModel = mongoose.model(constants.RELATIONAL_DB_NAMES.ORDERS, OrderSchema);
export default OrderModel

export const createOrder = async (orderObj: Record<string, any>) => {
    return await OrderModel.create(orderObj);
}

export const updateOrderById = async (id: string, updateObj: Record<string, any>) => {
    const idObj = DB.getObjectId(id);
    return await OrderModel.findOneAndUpdate({ _id: idObj }, updateObj, { new: true });
}

export const getOrderById = async (id: string) => {
    const idObj = DB.getObjectId(id);
    return await OrderModel.findOne({ _id: idObj });
}

export const updateOrderItemsStatus = async (orderId: string, status: string) => {
    const idObj = DB.getObjectId(orderId);
    // Set status for all items in the order
    return await OrderModel.findOneAndUpdate({ _id: idObj }, { $set: { "items.$[].status": status } }, { new: true });
}