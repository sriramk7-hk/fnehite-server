import { FintechPrimitivesServiceClient } from "../axios";
import fintechPrimitives from "../../constants/fintech-primitives";
import redisClient from "../redis";
import { updateReportById, getFundSchemeWiseAum, createReport, updateInvestmentAccountReportByMFInvestmentAccount, updateSchemeWiseReturnsByMFInvestmentAccount } from "../../models/investormasters/report";
import { getInvestmentAccountByInvestorProfile } from "../../models/investormasters/investmentaccountmaster";
import { REPORT_TYPE } from "../../enums/investormasters";
import constants from "../../constants";

async function getInvestmentAccountWiseReturns(mfInvestmentAccountId: string) {
  if (!mfInvestmentAccountId) throw new Error("Missing MF investment account id");

  const payload = {
    mf_investment_account: mfInvestmentAccountId
  };

  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintechPrimitives.ENDPOINTS.INVESTMENT_ACCOUNT_WISE_RETURNS,
      payload
    );

    if (res && res.data) {
      return res.data;
    }
  } catch (error: any) {
    throw new Error("Unexpected response from fintech primitives when fetching investment account wise returns: " + (error.response?.data?.message || error.message));
  }
}

async function getSchemeWiseReturns(mfInvestmentAccountId: string, tradedOnTo?: string) {
  if (!mfInvestmentAccountId) throw new Error("Missing MF investment account id");

  const payload: any = {
    mf_investment_account: mfInvestmentAccountId
  };

  if (tradedOnTo) {
    payload.traded_on_to = tradedOnTo;
  }

  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintechPrimitives.ENDPOINTS.SCHEME_WISE_RETURNS,
      payload
    );

    if (res && res.data) {
      return res.data;
    }
  } catch (error: any) {
    throw new Error("Unexpected response from fintech primitives when fetching scheme wise returns: " + (error.response?.data?.message || error.message));
  }
}

async function getFundSchemeCategoryWiseAumSummary(partner?: string, tradedOnFrom?: string, tradedOnTo?: string) {
  const payload: any = {};
  if (partner) payload.partner = partner;
  if (tradedOnFrom) payload.traded_on_from = tradedOnFrom;
  if (tradedOnTo) payload.traded_on_to = tradedOnTo;

  try {
    const res = await FintechPrimitivesServiceClient.post(
      fintechPrimitives.ENDPOINTS.FUND_SCHEME_CATEGORY_WISE_AUM_SUMMARY,
      payload
    );
    if (res && res.data) return res.data;
  } catch (error: any) {
    throw new Error("Unexpected response from fintech primitives when fetching AUM summary: " + (error.response?.data?.message || error.message));
  }
}

async function SyncFundSchemeCategoryWiseAumSummary(partner?: string, tradedOnFrom?: string, tradedOnTo?: string) {

  // 1. Generate cache key
  const cacheKey = `${constants.REDIS_CACHE_KEY_HEADER.AUM_BY_SCHEME}:${partner || 'default'}:${tradedOnFrom || 'none'}:${tradedOnTo || 'none'}`;

  try {

    // 2. Check Redis Cache
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }

    // 4. Fetch data from Fintech Primitives
    const reportData = await getFundSchemeCategoryWiseAumSummary(partner, tradedOnFrom, tradedOnTo);

    if (!reportData || !reportData.data || !reportData.data.columns || !reportData.data.rows) {
      throw new Error("Failed to fetch or parse AUM summary report data from fintech primitives");
    }

    const { rows } = reportData.data;
    let fundSchemeWiseAum: Record<string, number> = {};

    if (rows.length > 0) {
      rows.forEach((row: any) => {
        const category = row[0];
        const value = row[1];
        fundSchemeWiseAum[category] = value;
      });
    }

    let existingReport = await getFundSchemeWiseAum();

    if (existingReport) {
      await updateReportById(existingReport._id.toString(), { fundSchemeWiseAum });
    } else {
      await createReport(
        { fundSchemeWiseAum, reportType: REPORT_TYPE.FUND_SCHEME_WISE_AUM }
      );
    }

    // 6. Cache in Redis for 30 days
    await redisClient.set(cacheKey, JSON.stringify(fundSchemeWiseAum), { EX: constants.REDIS_TIME_DURATIONS.THIRTY_DAYS });

    return fundSchemeWiseAum;

  } catch (error: any) {
    throw error;
  }
}

async function SyncInvestmentAccountReturns(investorProfileId: string) {
  try {
    // 1. Get the investment account master to get mf_investment_account ID
    const cacheKey = `${constants.REDIS_CACHE_KEY_HEADER.INVESTMENT_ACCOUNT_WISE_RETURNS}:${investorProfileId}`

    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);

    if (!investmentAccount || !investmentAccount.investaccountMasterId) {
      throw new Error('Mutual Fund Investment Account not found for this investor.');
    }

    const mfInvestmentAccountId = investmentAccount.investaccountMasterId;

    // 2. Fetch reports from fintech primitives
    const reportData = await getInvestmentAccountWiseReturns(mfInvestmentAccountId);

    if (!reportData || !reportData.data || !reportData.data.columns || !reportData.data.rows) {
      throw new Error('Failed to fetch or parse report data from fintech primitives');
    }

    const { rows } = reportData.data;

    // 3. Process the data
    let investaccountGains: Record<string, any> = {};

    if (rows.length > 0) {
      const rowData = rows[0];

      investaccountGains.investedAmount = rowData[1];
      investaccountGains.currentValue = rowData[2];
      investaccountGains.unrealizedGain = rowData[3];
      investaccountGains.absoluteReturn = rowData[4];
      investaccountGains.cagr = rowData[5];
      investaccountGains.xirr = rowData[6];
    }

    // 4. Update the local database model
    await updateInvestmentAccountReportByMFInvestmentAccount(
      investmentAccount._id.toString(),
      { investaccountGains, mfInvestmentAccountId: investmentAccount._id.toString(), reportType: REPORT_TYPE.MF_INVESTMENT_ACCOUNT_WISE_RETURNS }
    );

    await redisClient.set(cacheKey, JSON.stringify(investaccountGains), { EX: constants.REDIS_TIME_DURATIONS.ONE_DAY });

    return investaccountGains;
  } catch (error: any) {
    throw error;
  }
}

async function SyncSchemeWiseReturns(investorProfileId: string, tradedOnTo?: string) {
  try {

    const cacheKey = `${constants.REDIS_CACHE_KEY_HEADER.SCHEME_WISE_RETURNS}:${investorProfileId}`

    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const investmentAccount = await getInvestmentAccountByInvestorProfile(investorProfileId);

    if (!investmentAccount || !investmentAccount.investaccountMasterId) {
      throw new Error('Mutual Fund Investment Account not found for this investor.');
    }

    const mfInvestmentAccountId = investmentAccount.investaccountMasterId;

    const reportData = await getSchemeWiseReturns(mfInvestmentAccountId, tradedOnTo);

    if (!reportData || !reportData.data || !reportData.data.columns || !reportData.data.rows) {
      throw new Error('Failed to fetch or parse scheme wise report data from fintech primitives');
    }

    const { rows } = reportData.data;

    let schemeWiseReturns: any[] = [];

    if (rows.length > 0) {
      schemeWiseReturns = rows.map((row: any) => ({
        isin: row[0],
        schemeName: row[1],
        planType: row[2],
        investmentOption: row[3],
        asOn: new Date(row[4]),
        nav: row[5],
        investedAmount: row[6],
        currentValue: row[7],
        unrealizedGain: row[8],
        absoluteReturn: row[9],
        averageBuyingValue: row[10],
        units: row[11],
        xirr: row[12]
      }));
    }

    await updateSchemeWiseReturnsByMFInvestmentAccount(
      investmentAccount._id.toString(),
      { schemeWiseReturns, mfInvestmentAccountId: investmentAccount._id.toString(), reportType: REPORT_TYPE.SCHEME_WISE_RETURNS }
    );

    await redisClient.set(cacheKey, JSON.stringify(schemeWiseReturns), { EX: constants.REDIS_TIME_DURATIONS.ONE_DAY });

    return schemeWiseReturns;
  } catch (error: any) {
    throw error;
  }
}

export { getInvestmentAccountWiseReturns, getSchemeWiseReturns, getFundSchemeCategoryWiseAumSummary, SyncFundSchemeCategoryWiseAumSummary, SyncInvestmentAccountReturns, SyncSchemeWiseReturns };
