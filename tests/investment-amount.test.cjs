// Run with: node tests/investment-amount.test.cjs
require('ts-node/register/transpile-only');
const assert = require('node:assert/strict');
const { test, after } = require('node:test');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const axios = require('axios');
const HttpStatus = require('http-status').default;
const { Decimal128 } = require('mongoose').Types;
const { AppError, GlobalErrorHandler } = require('../src/utils/error-handler');
const { logger } = require('../src/utils/logger');
const { assertInvestmentAmount, normalizeFundAmount } = require('../src/logic/investment-amount');
const { toPurchaseError } = require('../src/utils/purchases/purchase-error');

logger.silent = true;
after(() => logger.close());

// Load the real module while isolating database/auth/reconciliation dependencies.
// Provider tests below use an actual Axios client and a local HTTP server.
function loadIsolated(relativePath, overrides) {
    const filename = path.resolve(__dirname, relativePath);
    const loaded = new Module(filename, module);
    loaded.filename = filename;
    loaded.paths = Module._nodeModulePaths(path.dirname(filename));
    const originalRequire = loaded.require.bind(loaded);
    loaded.require = (id) => {
        if (Object.hasOwn(overrides, id)) return overrides[id];
        if (id.startsWith('.') && !/\/enums\/|\/constants(?:\/|$)/.test(id)) return {};
        if (id.includes('fintech-primitives')) return {};
        return originalRequire(id);
    };
    loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText, filename);
    return loaded.exports;
}

const fund = {
    _id: 'fund-id', isin: 'TESTISIN', schemeName: 'Test Fund',
    thresholds: [
        { type: 'lumpsum', amountMin: Decimal128.fromString('500'), amountMax: Decimal128.fromString('10000') },
        { type: 'sip', frequency: 'daily', amountMin: '100', amountMax: '1000' },
        { type: 'sip', frequency: 'monthly', amountMin: '1000', amountMax: '20000' },
    ],
};
const isBadRequest = (error) => error instanceof AppError && error.statusCode === HttpStatus.BAD_REQUEST;

test('normalizes Decimal128 and rejects unavailable or nonfinite limits', () => {
    assert.equal(normalizeFundAmount(Decimal128.fromString('500.50')), 500.5);
    for (const value of [null, undefined, '', ' ', 'invalid', '500x', Infinity, NaN, false]) {
        assert.equal(normalizeFundAmount(value), null);
    }
});

test('accepts inclusive min/max and rejects invalid amounts', () => {
    for (const amount of [500, 500.5, 5000, 10000]) assert.doesNotThrow(() => assertInvestmentAmount(fund, amount, 'lumpsum'));
    for (const amount of [499.99, 10000.01, 0, -1, NaN, Infinity, '', '500', null, undefined]) {
        assert.throws(() => assertInvestmentAmount(fund, amount, 'lumpsum'), isBadRequest);
    }
    assert.throws(() => assertInvestmentAmount(fund, 499, 'lumpsum'), /Test Fund: minimum investment amount is ₹500/);
    assert.throws(() => assertInvestmentAmount(fund, 10001, 'lumpsum'), /maximum investment amount is ₹10,000/);
});

test('selects the requested SIP frequency and blocks missing or contradictory limits', () => {
    assert.doesNotThrow(() => assertInvestmentAmount(fund, 100, 'sip', 'daily'));
    assert.throws(() => assertInvestmentAmount(fund, 100, 'sip', 'monthly'), isBadRequest);
    assert.doesNotThrow(() => assertInvestmentAmount(fund, 20000, 'sip', 'monthly'));
    assert.throws(() => assertInvestmentAmount(fund, 1000, 'sip', 'weekly'), /limits are unavailable/);
    for (const threshold of [{}, { amountMin: 500 }, { amountMin: null, amountMax: 1000 },
        { amountMin: -1, amountMax: 1000 }, { amountMin: 500, amountMax: 0 }, { amountMin: 1000, amountMax: 500 }]) {
        assert.throws(() => assertInvestmentAmount({ thresholds: [{ type: 'lumpsum', ...threshold }] }, 500, 'lumpsum'), isBadRequest);
    }
    assert.throws(() => assertInvestmentAmount(null, 500, 'lumpsum'), isBadRequest);
});

test('single and batch logic reject invalid amounts before provider calls or writes', async () => {
    let providerCalls = 0;
    let writes = 0;
    const provider = async () => { providerCalls++; return { data: [] }; };
    const write = async () => { writes++; };
    const shared = {
        '../utils/logger': { logger },
        './investment-amount': { assertInvestmentAmount, normalizeFundAmount },
        './execution-investor': { resolveExecutionInvestor: async () => ({ recordedInvestorId: 'investor', executionInvestorId: 'investor' }) },
        '../models/mutualfundsmaster': { getFundByISIN: async () => fund, getIndividualFunds: async () => [fund] },
        '../models/investormasters/investmentaccountmaster': { getInvestmentAccountByInvestorProfile: async () => ({ investaccountMasterId: 'account' }) },
        '../models/transactionmasters/mandatemaster': { getMandateById: async () => ({ mandateOldReferenceId: 'mandate' }) },
        '../utils/purchases/mfpurchases': { createMFOrder: provider, createBatchMFOrder: provider, createPurchasePlanSIP: provider, createBatchPurchasePlanSIP: provider },
        '../models/transactionmasters/ordermaster': { createOrder: write },
        '../models/transactionmasters/transactionmaster': { createTransaction: write },
    };
    const lumpsum = loadIsolated('../src/logic/mutualfunds.ts', shared);
    const sip = loadIsolated('../src/logic/purchase-plan.ts', shared);
    await assert.rejects(lumpsum.InitiateMFLumpsumPurchase({ investorId: 'investor', isin: fund.isin, amount: 499 }), isBadRequest);
    await assert.rejects(sip.InitiateSIPPurchase({ investorId: 'investor', isin: fund.isin, amount: 999, frequency: 'monthly' }), isBadRequest);
    await assert.rejects(lumpsum.ProcessBatchLumpsumOrder([{ isin: fund.isin, amount: 500 }, { isin: fund.isin, amount: 499 }], { investorId: 'investor' }), isBadRequest);
    await assert.rejects(sip.ProcessBatchSIPOrder([{ isin: fund.isin, amount: 20001, frequency: 'monthly' }], { investorId: 'investor' }), isBadRequest);
    assert.equal(providerCalls, 0);
    assert.equal(writes, 0);
    await lumpsum.InitiateMFLumpsumPurchase({ investorId: 'investor', isin: fund.isin, amount: 500 });
    await sip.InitiateSIPPurchase({ investorId: 'investor', isin: fund.isin, amount: 1000, frequency: 'monthly' });
    assert.equal(providerCalls, 2);
});

test('cart validates all funds and expanded bundle allocations before submission', async () => {
    let providerCalls = 0;
    const provider = async () => { providerCalls++; return { data: [] }; };
    const cart = loadIsolated('../src/logic/cart.ts', {
        '../utils/logger': { logger },
        '../utils/error-handler': { AppError },
        './investment-amount': { assertInvestmentAmount },
        '../models/investormasters/investorprofilemaster': { getProfileById: async () => ({ _id: 'investor' }) },
        '../models/investormasters/investmentaccountmaster': { getInvestmentAccountByInvestorProfile: async () => ({ investaccountMasterId: 'account' }) },
        '../models/transactionmasters/mandatemaster': { getMandateById: async () => ({ mandateOldReferenceId: 'mandate' }) },
        '../models/mutualfundsmaster': {
            getIndividualFunds: async () => [fund],
            getFundByBundleId: async () => ({ _id: 'bundle', bundleConstituents: [{ fundId: fund, percentage: 50 }] }),
        },
        '../utils/purchases/mfpurchases': { createBatchMFOrder: provider, createBatchPurchasePlanSIP: provider },
    });
    const input = { investorId: 'investor', items: [{ type: 'FUND', isin: fund.isin, amount: 500 }, { type: 'FUND', isin: fund.isin, amount: 10001 }] };
    await assert.rejects(cart.ProcessCartLumpsumCheckout(input), isBadRequest);
    await assert.rejects(cart.ProcessCartLumpsumCheckout({ ...input, items: [{ type: 'BUNDLE', bundleId: 'bundle', amount: 900 }] }), isBadRequest);
    await assert.rejects(cart.ProcessCartSIPCheckout({ ...input, items: [{ type: 'FUND', isin: fund.isin, amount: 500, frequency: 'monthly', mandateId: 'mandate' }] }), isBadRequest);
    assert.equal(providerCalls, 0);
    await cart.ProcessCartLumpsumCheckout({ ...input, items: [input.items[0]] });
    assert.equal(providerCalls, 1);
});

test('provider validation survives real HTTP, purchase helpers, controller and error response', async () => {
    let status = HttpStatus.BAD_REQUEST;
    let calls = 0;
    const server = http.createServer((req, res) => {
        calls++;
        req.resume();
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { code: null, errors: [{ field: 'amount', message: 'should be greater than the min investment amount' }], message: 'Validation failed. 1 error(s)', status } }));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
        const purchase = loadIsolated('../src/utils/purchases/mfpurchases.ts', {
            '../axios': { FintechPrimitivesServiceClient: axios.create({ baseURL: `http://127.0.0.1:${server.address().port}`, proxy: false }) },
            '../logger': { logger },
            './purchase-error': { toPurchaseError },
            '../../constants/fintech-primitives': { ENDPOINTS: {
                CREATE_PATCH_MF_ORDER: '/v2/mf_purchases', CREATE_PATCH_BATCH_MF_ORDER: '/v2/mf_purchases/batch',
                CREATE_PATCH_PURCHASE_PLAN_SIP: '/v2/mf_purchase_plans', CREATE_BATCH_PATCH_PURCHASE_PLAN_SIP: '/v2/mf_purchase_plans/batch',
            } },
        });
        for (const create of [purchase.createMFOrder, purchase.createBatchMFOrder, purchase.createPurchasePlanSIP, purchase.createBatchPurchasePlanSIP]) {
            await assert.rejects(create({ amount: 100 }), (error) => isBadRequest(error) && error.message === 'amount: should be greater than the min investment amount');
        }
        const controller = loadIsolated('../src/controller/mfPurchase.ts', {
            '../utils/logger': { logger }, '../utils/error-handler': { AppError },
            '../logic/mutualfunds': { InitiateMFLumpsumPurchase: purchase.createMFOrder },
        });
        let forwarded;
        await controller.CreateLumpsumPurchase({ body: { investorId: 'investor', isin: fund.isin, amount: 100 }, headers: {} }, {}, (error) => { forwarded = error; });
        let responseCode;
        let body;
        GlobalErrorHandler(forwarded, {}, { status(code) { responseCode = code; return this; }, send(value) { body = value; } }, () => {});
        assert.equal(responseCode, HttpStatus.BAD_REQUEST);
        assert.deepEqual(body, { status: 'fail', message: 'amount: should be greater than the min investment amount' });
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        await assert.rejects(purchase.createMFOrder({}), (error) => !(error instanceof AppError) && error.message === 'Failed to create MF order');
        assert.equal(calls, 6);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});
