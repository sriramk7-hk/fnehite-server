const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const load = require('./load-typescript.cjs');
class AppError extends Error { constructor(message, statusCode) { super(message); this.statusCode = statusCode; } }
const verifier = enabled => load('src/middleware/verify-webhook.ts', {
    '../utils/error-handler': { AppError },
    '../constants/fintech-primitives': { VERIFY_WEBHOOK_SIGNATURE: enabled },
}).VerifyFPSignatureWebhook;
const VerifyFPSignatureWebhook = verifier(true);

test('signed webhook verifies exact body bytes without early acknowledgement', () => {
    process.env.FP_HMAC_KEY = 'test-secret';
    const rawBody = Buffer.from('{ "id": "event-1", "value": 1 }');
    const signature = createHmac('sha256', 'test-secret').update(rawBody).digest('base64');
    let called = false;
    VerifyFPSignatureWebhook({ rawBody, header: () => `key:${signature}` }, {}, error => { assert.equal(error, undefined); called = true; });
    assert.equal(called, true);
});
test('altered, unsigned, malformed and unconfigured webhooks are rejected', () => {
    for (const [secret, signature, expected] of [['test-secret', 'key:bad', 401], ['test-secret', undefined, 401], ['', undefined, 503]]) {
        process.env.FP_HMAC_KEY = secret;
        VerifyFPSignatureWebhook({ rawBody: Buffer.from('{}'), header: () => signature }, {}, error => assert.equal(error.statusCode, expected));
    }
});

test('explicitly disabling verification bypasses the signature and secret checks', () => {
    delete process.env.FP_HMAC_KEY;
    let nextCalls = 0;
    verifier(false)({ header() { throw new Error('Signature should not be read'); } }, {}, error => {
        assert.equal(error, undefined); nextCalls++;
    });
    assert.equal(nextCalls, 1);
});

test('only boolean false disables webhook verification', () => {
    process.env.FP_HMAC_KEY = 'test-secret';
    for (const enabled of [true, undefined, null, 'false', 0]) {
        verifier(enabled)({ header: () => undefined }, {}, error => assert.equal(error.statusCode, 401));
    }
});
