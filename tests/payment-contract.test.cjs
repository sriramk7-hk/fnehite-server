const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ts = require('typescript');
const load = require('./load-typescript.cjs');

test('payment wire values remain aligned between separate client and server repositories', () => {
    const server = load('src/enums/transaction.ts');
    const client = load('../fnehite-mvp/enums/payment.ts');
    for (const name of ['COLLECTION_OUTCOME', 'PURCHASE_OUTCOME', 'PAYMENT_ACTION', 'PAYMENT_STATUS', 'PAYMENT_METHODS', 'PAYMENT_ITEM_STATUS', 'MANDATE_STATUS', 'CONSENT_TYPE', 'CONSENT_STATUS']) {
        assert.deepEqual(client[name], server[name], name);
    }
    assert.deepEqual(load('../fnehite-mvp/constants/fund.ts').ORDER_TYPE, server.ORDER_TYPE);
    assert.deepEqual(load('../fnehite-mvp/enums/funds.ts').SIP_PLAN_STATUS, server.TRANSACTION_PLAN_STATUS);
});

test('payment contracts reject invalid strings at compile time', () => {
    const program = ts.createProgram([path.join(__dirname, 'payment-types.fixture.ts')], {
        strict: true, noEmit: true, skipLibCheck: true, types: [],
        target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
        moduleResolution: ts.ModuleResolutionKind.Node10,
        baseUrl: path.resolve(__dirname, '../../fnehite-mvp'), paths: { '@/*': ['./*'] },
    });
    const diagnostics = ts.getPreEmitDiagnostics(program);
    assert.deepEqual(diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')), []);
});
