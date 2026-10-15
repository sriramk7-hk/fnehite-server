const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');
const { AsyncLocalStorage } = require('node:async_hooks');

test('parallel identical requests execute once, replay results, and reject changed payloads', async () => {
    const rows = new Map();
    const { PaymentIdempotency } = load('src/middleware/payment-idempotency.ts', {
        '../logic/investment-context': { investmentContext: new AsyncLocalStorage() },
        '../utils/error-handler': { AppError: class extends Error { constructor(message, status) { super(message); this.status = status; } } },
        '../models/payment-operation': {
            create: async row => { if (rows.has(row._id)) throw { code: 11000 }; rows.set(row._id, row); },
            findById: async id => rows.get(id), updateOne: async (filter, update) => Object.assign(rows.get(filter._id), update.$set),
        },
    });
    const response = () => ({ locals: {}, statusCode: 200, status(code) { this.statusCode = code; return this; }, send(body) { this.body = body; return this; } });
    const req = { user: { userInfoId: 'user' }, path: '/purchase/lumpsum', header: () => 'stable-key', body: { amount: 100, investorId: 'investor' } };
    let executions = 0; const errors = [], first = response();
    await Promise.all([PaymentIdempotency(req, first, error => error ? errors.push(error) : executions++),
        PaymentIdempotency(req, response(), error => error ? errors.push(error) : executions++)]);
    assert.equal(executions, 1); assert.equal(errors[0].status, 409);
    first.send({ orderId: 'saved-order' }); await new Promise(resolve => setImmediate(resolve));
    const replay = response(); await PaymentIdempotency(req, replay, () => executions++);
    assert.deepEqual(replay.body, { orderId: 'saved-order' }); assert.equal(executions, 1);
    await PaymentIdempotency({ ...req, body: { ...req.body, amount: 200 } }, response(), error => errors.push(error));
    assert.equal(errors.at(-1).status, 409);
});
