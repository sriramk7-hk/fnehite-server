import DB from "../../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../../constants";
import { ORDER_TYPE, ORDER_STATUS, TRANSACTION_PLAN_STATUS } from "../../enums/transaction";
import { SIP_FREQUENCY } from "../../enums/funds";
import { getTransactionsByOrderIds } from "./transactionmaster";
import { increaseGoalCurrentAmount, decreaseGoalCurrentAmount } from "../investormasters/goalmaster";
import { BUNDLE_ORDER_ID_PREFIX } from "../../constants/funds";
import { isBatchedOrderId } from "../../constants/cart";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const OrderSchema = new mongoose.Schema({
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
    executedByInvestorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE, required: false, index: true },
    orderType: { type: String, enum: Object.values(ORDER_TYPE) },
    bundleId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, default: null },
    uniqueBundleOrderId: { type: String },
    totalAmount: { type: mongoose.Schema.Types.Decimal128 },
    allottedUnits: { type: mongoose.Schema.Types.Decimal128 },
    purchasedAmount: { type: mongoose.Schema.Types.Decimal128 },
    purchasedPrice: { type: mongoose.Schema.Types.Decimal128 },
    allottedNavDate: { type: Date },
    status: { type: String, enum: Object.values(ORDER_STATUS) },
    transactionPlanStatus: { type: String, enum: Object.values(TRANSACTION_PLAN_STATUS) },
    isLinkedToGoal: { type: Boolean, default: false },
    goalId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.GOALS, default: null },
    isConsentUpdated: { type: Boolean, default: false },
    errorCode: { type: String, default: null },
    mfPurchasePlanReferenceId: { type: String },
    isSIPPlanOrder: { type: Boolean },
    sipPlanOrderId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.ORDERS },
    sipDetails: {
        frequency: { type: String, enum: Object.values(SIP_FREQUENCY) },
        installmentDay: { type: Number },
        startDate: { type: Date },
        endDate: { type: Date },
        lastInstallmentDate: { type: Date },
        nextInstallmentDate: { type: Date },
        totalInstallments: { type: Number },
        filledInstallments: { type: Number },
        isActive: { type: Boolean },
        activationDate: { type: Date },
        mandateId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.MANDATES } // Link to the authorized eNACH/UPI mandate
    },
    redemptionDetails: {
        requestedUnits: { type: mongoose.Schema.Types.Decimal128 },
        requestedAmount: { type: mongoose.Schema.Types.Decimal128 },
        bankAccountId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.BANK_ACCOUNTS },
    },
    items: [{
        fundId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS },
        amount: { type: mongoose.Schema.Types.Decimal128 },
        weightage: { type: mongoose.Schema.Types.Decimal128 },
        unitsToRedeem: { type: mongoose.Schema.Types.Decimal128 },
        amountToRedeem: { type: mongoose.Schema.Types.Decimal128 }
    }],
    scheduledOn: { type: Date, default: null },
    placedAt: { type: Date, default: Date.now }
}, { timestamps: true })

OrderSchema.plugin(paginate)

const OrderModel = mongoose.model(constants.RELATIONAL_DB_NAMES.ORDERS, OrderSchema);
export default OrderModel

const POPULATE_FUND_WITH_AMC = {
    path: 'items.fundId',
    populate: {
        path: "amcId",
        select: "name code image -_id"
    }
}

export const createOrder = async (orderObj: Record<string, any>) => {
    return await OrderModel.create(orderObj);
}

export const updateOrderById = async (id: string, updateObj: Record<string, any>) => {
    const idObj = DB.getObjectId(id);
    return await OrderModel.findOneAndUpdate({ _id: idObj }, updateObj, { new: true });
}

export const updateOrderByMfPurchasePlanId = async (id: string, updateObj: Record<string, any>) => {
    return await OrderModel.findOneAndUpdate({ mfPurchasePlanReferenceId: id }, updateObj, { new: true });
}

export const getOrderById = async (id: string) => {
    const idObj = DB.getObjectId(id);
    return await OrderModel.findOne({ _id: idObj });
}

export const getCreatedSIPOrders = async () => {
    return await OrderModel.find({ orderType: ORDER_TYPE.SIP, transactionPlanStatus: TRANSACTION_PLAN_STATUS.CREATED });
}

export const getActiveSIPOrders = async () => {
    return await OrderModel.find({ orderType: ORDER_TYPE.SIP, transactionPlanStatus: TRANSACTION_PLAN_STATUS.ACTIVE });
}

export const getActiveSIPOrdersByMandateId = async (mandateId: string) => {
    const idObj = DB.getObjectId(mandateId);
    return await OrderModel.find({
        'sipDetails.mandateId': idObj,
        transactionPlanStatus: { $in: [TRANSACTION_PLAN_STATUS.ACTIVE, TRANSACTION_PLAN_STATUS.CREATED] },
        orderType: ORDER_TYPE.SIP
    });
}

export const getOrdersByGoalIds = async (ids: string[]) => {
    const idObjs = ids.map(id => DB.getObjectId(id));
    return await OrderModel.find({ goalId: { $in: idObjs } }).populate(POPULATE_FUND_WITH_AMC);
}

export const updateOrdersByIds = async (ids: string[], updateObj: Record<string, any>) => {
    const idObjs = ids.map(id => DB.getObjectId(id));
    return await OrderModel.updateMany({ _id: { $in: idObjs } }, updateObj);
}

// Lightweight association: writes goalId + isLinkedToGoal without touching currentAmount.
// Used at order-creation time. The webhook `MF_PURCHASE_SUCCESSFUL` is the only writer of currentAmount.
export const attachGoalToOrder = async (orderId: string, goalId: string) => {
    const orderIdObj = DB.getObjectId(orderId);
    const goalIdObj = DB.getObjectId(goalId);
    return await OrderModel.updateOne({ _id: orderIdObj }, { goalId: goalIdObj, isLinkedToGoal: true });
};

export const attachGoalToBundleOrders = async (uniqueBundleOrderId: string, goalId: string) => {
    const goalIdObj = DB.getObjectId(goalId);
    return await OrderModel.updateMany({ uniqueBundleOrderId }, { goalId: goalIdObj, isLinkedToGoal: true });
};

export const assignGoalToOrders = async (orderIds: string[], goalId: string) => {
    const goalIdObj = DB.getObjectId(goalId);
    let resolvedOrderIds: string[] = [];

    // Resolve bundle IDs to constituent orders
    for (const id of orderIds) {
        if (isBatchedOrderId(id)) {
            const bundleOrders = await OrderModel.find({ uniqueBundleOrderId: id });
            resolvedOrderIds.push(...bundleOrders.map(o => String(o._id)));
        } else {
            resolvedOrderIds.push(id);
        }
    }

    const orderIdObjs = resolvedOrderIds.map(id => DB.getObjectId(id));
    const orders = await OrderModel.find({ _id: { $in: orderIdObjs } });
    let amountToIncrement = 0;

    console.log(orders)

    for (const order of orders) {
        if (order.orderType === ORDER_TYPE.SIP) {
            const childOrders = await OrderModel.find({ sipPlanOrderId: order._id, status: ORDER_STATUS.SUCCESSFUL });
            for (const child of childOrders) {
                if (child.totalAmount) {
                    amountToIncrement += parseFloat(child.totalAmount.toString());
                }
            }
        } else {
            if (order.status === ORDER_STATUS.SUCCESSFUL && order.totalAmount) {
                amountToIncrement += parseFloat(order.totalAmount.toString());
            }
        }
    }

    const updateResult = await OrderModel.updateMany({ _id: { $in: orderIdObjs } }, { goalId: goalIdObj, isLinkedToGoal: true });

    if (amountToIncrement > 0) {
        await increaseGoalCurrentAmount(goalId, amountToIncrement);
    }

    return updateResult;
}

export const unassignOrdersFromGoal = async (orderIds: string[], goalId: string, shouldDecrementAmount: boolean = true) => {
    const goalIdObj = DB.getObjectId(goalId);
    let resolvedOrderIds: string[] = [];

    // Resolve bundle IDs to constituent orders
    for (const id of orderIds) {
        if (isBatchedOrderId(id)) {
            const bundleOrders = await OrderModel.find({ uniqueBundleOrderId: id });
            resolvedOrderIds.push(...bundleOrders.map(o => String(o._id)));
        } else {
            resolvedOrderIds.push(id);
        }
    }

    const orderIdObjs = resolvedOrderIds.map(id => DB.getObjectId(id));
    const orders = await OrderModel.find({ _id: { $in: orderIdObjs }, goalId: goalIdObj });
    let amountToDecrement = 0;

    for (const order of orders) {
        if (order.orderType === ORDER_TYPE.SIP) {
            const childOrders = await OrderModel.find({ sipPlanOrderId: order._id, status: ORDER_STATUS.SUCCESSFUL });
            for (const child of childOrders) {
                if (child.totalAmount) {
                    amountToDecrement += parseFloat(child.totalAmount.toString());
                }
            }
        } else {
            if (order.status === ORDER_STATUS.SUCCESSFUL && order.totalAmount) {
                amountToDecrement += parseFloat(order.totalAmount.toString());
            }
        }
    }

    const updateResult = await OrderModel.updateMany({ _id: { $in: orderIdObjs }, goalId: goalIdObj }, { goalId: null, isLinkedToGoal: false });

    if (shouldDecrementAmount && amountToDecrement > 0) {
        await decreaseGoalCurrentAmount(goalId, amountToDecrement);
    }

    return updateResult;
}

export const bulkWriteOrders = async (operations: any[]) => {
    return await OrderModel.bulkWrite(operations);
}

export const getSIPOrdersForInvestor = async (investorId: string) => {
    const idObj = DB.getObjectId(investorId);
    return await OrderModel.find({ investorId: idObj, orderType: ORDER_TYPE.SIP }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
}

export const getSIPPlanOrdersForInvestor = async (investorId: string) => {
    const idObj = DB.getObjectId(investorId);
    return await OrderModel.find({ mfPurchasePlanReferenceId: { $ne: null }, investorId: idObj, orderType: ORDER_TYPE.SIP }).populate([POPULATE_FUND_WITH_AMC, 'goalId']).sort({ placedAt: -1 });
}

export const getPendingOrdersForInvestors = async (investorId: string) => {
    const idObj = DB.getObjectId(investorId);
    const pending = await OrderModel.find({ orderType: ORDER_TYPE.LUMPSUM, investorId: idObj, status: { $nin: [ORDER_STATUS.SUCCESSFUL, ORDER_STATUS.CANCELLED] } }).select("_id uniqueBundleOrderId").lean();
    const groups = pending.map(order => order.uniqueBundleOrderId).filter(Boolean);
    // Include settled siblings so a partially allocated group remains accurate.
    return await OrderModel.find({
        investorId: idObj, orderType: ORDER_TYPE.LUMPSUM,
        $or: [{ _id: { $in: pending.map(order => order._id) } }, { uniqueBundleOrderId: { $in: groups } }],
    }).populate([POPULATE_FUND_WITH_AMC, 'bundleId', 'goalId', 'sipPlanOrderId']).sort({ placedAt: -1 });
}

export const getSIPOrdersForPlans = async (orderIds: string[]) => {
    const orderIdObjs = orderIds.map(id => DB.getObjectId(id));
    return await OrderModel.find({ isSIPPlanOrder: true, sipPlanOrderId: { $in: orderIdObjs }, orderType: ORDER_TYPE.LUMPSUM }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
}

export const getOrdersByUniqueBundleOrderId = async (id: string) => {
    return await OrderModel.find({ uniqueBundleOrderId: id }).populate(POPULATE_FUND_WITH_AMC);
}

export const getUnlinkedSuccessfulOrdersLumpsumForInvestor = async (investorId: string) => {
    const idObj = DB.getObjectId(investorId);
    return await OrderModel.find({
        investorId: idObj,
        status: ORDER_STATUS.SUCCESSFUL,
        isLinkedToGoal: false
    }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
}

export const getUnlinkedSuccessfulActiveOrdersSIPForInvestor = async (investorId: string) => {
    const idObj = DB.getObjectId(investorId);
    return await OrderModel.find({
        investorId: idObj,
        transactionPlanStatus: { $in: [TRANSACTION_PLAN_STATUS.ACTIVE, TRANSACTION_PLAN_STATUS.COMPLETED] },
        isLinkedToGoal: false
    }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
}

export const getOrdersLinkedWithGoals = async (goalIds: string[]) => {
    const goalIdObjs = goalIds.map(id => DB.getObjectId(id));
    return await OrderModel.find({ goalId: { $in: goalIdObjs }, isLinkedToGoal: true }).populate(POPULATE_FUND_WITH_AMC).sort({ placedAt: -1 });
}

export const getSuccessfulChildOrdersBySIPPlanOrderIds = async (ids: string[]) => {
    const idObjs = ids.map(id => DB.getObjectId(id));
    return await OrderModel.find({
        sipPlanOrderId: { $in: idObjs },
        status: ORDER_STATUS.SUCCESSFUL
    }).populate(POPULATE_FUND_WITH_AMC);
}
