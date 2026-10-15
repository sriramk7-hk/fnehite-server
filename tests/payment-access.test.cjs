const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');

test('order and opaque return links enforce investor ownership', async () => {
    const { PaymentAccess } = load('src/middleware/payment-access.ts', {
        '../models/transactionmasters/ordermaster': { getOrderById: async () => ({}) },
        '../constants/cart': { isBatchedOrderId: () => false },
        '../models/checkout-group': { findById: async () => null },
        '../logic/payment-orders': { loadPaymentOrders: async () => [{ investorId: 'owner' }] },
        '../models/transactionmasters/mandatemaster': {}, '../models/investormasters/goalmaster': {},
        '../logic/transaction-consent': { canUserManageInvestor: async (user, investor) => user === investor },
        '../models/transactionmasters/paymentsmaster': { findOne: async () => ({ orderId: 'order' }) },
        '../utils/error-handler': { AppError: class extends Error { constructor(message, status) { super(message); this.status = status; } } },
        '../utils/db': { getInstance: () => ({ isValidObjectId: () => true }) },
    });
    for (const params of [{ orderId: 'order' }, { attemptId: 'opaque-reference' }]) {
        let error;
        await PaymentAccess({ user: { userInfoId: 'stranger' }, params, body: {}, headers: {} }, {}, value => { error = value; });
        assert.equal(error.status, 403);
        const req = { user: { userInfoId: 'owner' }, params, body: {}, headers: { investorprofileid: 'forged' } };
        await PaymentAccess(req, {}, value => { error = value; });
        assert.equal(error, undefined); assert.equal(req.headers.investorprofileid, 'owner');
    }
});
