const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createHmac } = require('node:crypto');
const express = require('express');
const load = require('./load-typescript.cjs');
class AppError extends Error { constructor(message, statusCode) { super(message); this.statusCode = statusCode; } }

async function webhookServer(t, { failPersistOnce = false, verificationEnabled = true } = {}) {
    const previousSecret = process.env.FP_HMAC_KEY;
    process.env.FP_HMAC_KEY = 'local-webhook-test';
    t.after(() => {
        if (previousSecret === undefined) delete process.env.FP_HMAC_KEY;
        else process.env.FP_HMAC_KEY = previousSecret;
    });
    const events = new Map();
    const effects = [];
    const api = load('src/logic/payment-events.ts', {
        '../models/payment-event': {
            create: async row => {
                if (failPersistOnce) { failPersistOnce = false; throw new AppError('Storage unavailable', 503); }
                if (events.has(row._id)) throw { code: 11000 };
                events.set(row._id, { ...row, state: 'pending', attempts: 0, nextAttemptAt: new Date(0) });
            },
            findOneAndUpdate: async () => {
                const row = [...events.values()].find(row => row.state === 'pending' && row.nextAttemptAt <= new Date());
                if (!row) return null;
                row.state = 'processing'; row.attempts++; return { ...row };
            },
            updateOne: async (filter, update) => {
                const row = events.get(filter._id); Object.assign(row, update.$set);
                for (const key of Object.keys(update.$unset || {})) delete row[key];
            },
        },
        '../models/transactionmasters/paymentsmaster': { findOne: async () => ({ _id: 'payment', paymentMasterId: 7 }) },
        '../models/transactionmasters/ordermaster': {
            exists: async () => true,
            updateOne: async (filter, update) => { effects.push({ kind: 'plan', ...update.$set }); return { matchedCount: 1 }; },
        },
        '../models/transactionmasters/mandatemaster': {
            findOne: async () => ({ _id: 'mandate', mandateOldReferenceId: 7 }),
            findByIdAndUpdate: (id, update) => ({ populate: async () => {
                effects.push({ kind: 'mandate', ...update.$set }); return { _id: id, ...update.$set };
            } }),
        },
        '../utils/axios': { FintechPrimitivesServiceClient: { get: async () => ({
            data: { id: 7, status: 'FAILED', state: 'failed', mandate_status: 'REJECTED' },
        }) } },
        './payment-lifecycle': { applyPaymentSnapshot: async (payment, data) => { effects.push({ kind: 'payment', ...data }); return data; } },
        './purchase-effects': { applyPurchaseSnapshot: async data => { effects.push({ kind: 'purchase', ...data }); } },
        './provider-recovery': {}, '../utils/error-handler': { AppError },
        '../utils/logger': { logger: { warn() {}, error() {} } },
    });
    const signature = load('src/middleware/verify-webhook.ts', {
        '../utils/error-handler': { AppError },
        '../constants/fintech-primitives': { VERIFY_WEBHOOK_SIGNATURE: verificationEnabled },
    });
    const { InitializeWebhooks } = load('src/webhooks/index.ts', {
        express, '../logic/payment-events': api, '../middleware/verify-webhook': signature,
        './redemptions': { HandleWebhookEventRedemption: () => { throw new Error('Unexpected redemption'); } },
    });
    const app = express();
    app.use(express.json({ verify: (req, res, buffer) => { req.rawBody = Buffer.from(buffer); } }));
    app.use('/webhooks', InitializeWebhooks());
    app.use((error, req, res, next) => res.status(error.statusCode || 500).json({ message: error.message }));
    const server = http.createServer(app);
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    t.after(() => new Promise(resolve => server.close(resolve)));
    const post = (route, body, signed = true) => new Promise((resolve, reject) => {
        const headers = { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) };
        if (signed) headers['FP-Signature'] = 'test:' + createHmac('sha256', 'local-webhook-test').update(body).digest('base64');
        const request = http.request({ hostname: '127.0.0.1', port: server.address().port,
            path: '/webhooks/' + route, method: 'POST', headers, agent: false }, response => {
            let data = ''; response.on('data', chunk => { data += chunk; });
            response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(data) }));
        });
        request.on('error', reject); request.setTimeout(3000, () => request.destroy(new Error('Test request timed out')));
        request.end(body);
    });
    return { post, events, effects };
}

for (const [route, type, kind] of [
    ['payment', 'payment.failed', 'payment'], ['purchase', 'mf_purchase.failed', 'purchase'],
    ['purchaseplan', 'mf_purchase_plan.failed', 'plan'], ['mandate', 'mandate.rejected', 'mandate'],
]) {
    test('signed HTTP failure delivery through /' + route + ' is persisted and duplicates are acknowledged', async t => {
        const f = await webhookServer(t);
        // Deliberate whitespace verifies that the signature covers the original body bytes.
        const body = JSON.stringify({ id: 'event-' + kind, type, data: { object: { id: 7 } } }, null, 2);
        const first = await f.post(route, body);
        assert.equal(first.status, 202); assert.deepEqual(first.body, { received: true });
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(f.events.get('event-' + kind).state, 'complete');
        assert.equal(f.effects.length, 1); assert.equal(f.effects[0].kind, kind);
        assert.equal((await f.post(route, body)).status, 202); assert.equal(f.effects.length, 1);
    });
}
test('unsigned HTTP failure notifications cannot write the inbox or change payment state', async t => {
    const f = await webhookServer(t);
    const body = JSON.stringify({ id: 'unsigned', type: 'payment.failed', data: { object: { id: 7 } } });
    assert.equal((await f.post('payment', body, false)).status, 401);
    assert.equal(f.events.size, 0); assert.equal(f.effects.length, 0);
});
test('HTTP delivery receives a retryable error until inbox persistence succeeds', async t => {
    const f = await webhookServer(t, { failPersistOnce: true });
    const body = JSON.stringify({ id: 'retry', type: 'payment.failed', data: { object: { id: 7 } } });
    assert.equal((await f.post('payment', body)).status, 503);
    assert.equal(f.events.size, 0); assert.equal(f.effects.length, 0);
    assert.equal((await f.post('payment', body)).status, 202);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(f.events.get('retry').state, 'complete'); assert.equal(f.effects.length, 1);
});

test('disabled signature verification still processes unsigned events through the durable inbox', async t => {
    const f = await webhookServer(t, { verificationEnabled: false });
    const body = JSON.stringify({ id: 'verification-disabled', type: 'payment.failed', data: { object: { id: 7 } } });
    assert.equal((await f.post('payment', body, false)).status, 202);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(f.events.get('verification-disabled').state, 'complete');
    assert.equal(f.effects.length, 1);
});
