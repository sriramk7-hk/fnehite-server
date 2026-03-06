import axios from 'axios';
import { MUTUAL_FUNDS_ANALYTICS_TIMELINE, FUND_SUB_CATEGORY } from "../enums/funds"
import redisClient from './redis';
import constants from '../constants';
import { load } from 'cheerio';
import * as XLSX from "xlsx"
import { logger } from './logger';

const AMFI_TO_CONFIG_MAP = {
    "Multi Cap Fund": FUND_SUB_CATEGORY.MULTI_CAP,
    "Large Cap Fund": FUND_SUB_CATEGORY.LARGE_CAP,
    "Mid Cap Fund": FUND_SUB_CATEGORY.MID_CAP,
    "Small Cap Fund": FUND_SUB_CATEGORY.SMALL_CAP,
    "Large & Mid Cap Fund": FUND_SUB_CATEGORY.LARGE_AND_MID_CAP,
    "Flexi Cap Fund": FUND_SUB_CATEGORY.FLEXI_CAP,
    "ELSS": FUND_SUB_CATEGORY.ELSS,
    "Sectoral/ Thematic": FUND_SUB_CATEGORY.SECTORAL_THEMATIC,
    "Index Funds": FUND_SUB_CATEGORY.INDEX_PASSIVE,
    "Multi Asset Allocation": FUND_SUB_CATEGORY.MULTI_ASSET,
    "Aggressive Hybrid Fund": FUND_SUB_CATEGORY.EQUITY_HYBRID,
} as const;

interface AmfiExcelRow {
    [key: string]: any;
    'Scheme Name'?: string;
    'Category'?: string;
    'Net Assets Under Management'?: number | string;
}

type CategorizedAum = Record<typeof FUND_SUB_CATEGORY[keyof typeof FUND_SUB_CATEGORY], number>;

async function syncCategorizedAum(): Promise<CategorizedAum> {
    const pageUrl = "https://www.amfiindia.com/research-information/amfi-monthly";
    
    try {
        logger.info("🚀 Starting AMFI AUM Sync...");

        // 1. Scrape latest Excel URL
        const { data: html } = await axios.get<string>(pageUrl);
        const $ = load(html);
        const excelRelativeLink = $('a:contains("Excel")').first().attr('href');
        
        if (!excelRelativeLink) throw new Error("Excel link not found on AMFI page.");
        const excelUrl = `https://www.amfiindia.com${excelRelativeLink}`;

        // 2. Download Excel Buffer
        const response = await axios.get<ArrayBuffer>(excelUrl, { responseType: 'arraybuffer' });
        
        // 3. Parse Excel to JSON
        const workbook = XLSX.read(response.data, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0] || "";
        const sheet = workbook.Sheets[sheetName];
        
        // Cast rows to our interface
        const rows = XLSX.utils.sheet_to_json<AmfiExcelRow>(sheet || [], { range: 6 });

        // 4. Initialize result object with 0s
        const finalAumMapping = Object.values(FUND_SUB_CATEGORY).reduce((acc, cat) => {
            acc[cat as keyof CategorizedAum] = 0;
            return acc;
        }, {} as CategorizedAum);

        rows.forEach((row) => {
            // Mapping AMFI column names
            const amfiCategory = row['Scheme Name'] || row['Category'];
            
            /** * Logic to find the AUM column even if the header date changes 
             * e.g., "Net Assets Under Management as on January 31, 2026..."
             */
            const aumKey = Object.keys(row).find(key => 
                key.includes('Net Assets Under Management') || key.includes('Net AUM')
            );
            
            const rawAumValue = aumKey ? row[aumKey] : 0;
            const aumValue = typeof rawAumValue === 'number' ? rawAumValue : parseFloat(String(rawAumValue || 0));

            if (amfiCategory && !isNaN(aumValue)) {
                const configKey = AMFI_TO_CONFIG_MAP[amfiCategory.trim() as keyof typeof AMFI_TO_CONFIG_MAP];
                
                if (configKey) {
                    finalAumMapping[configKey] += aumValue;
                }
            }
        });

        // 5. Save to Redis
        await redisClient.setEx(constants.REDIS_CACHE_KEY_HEADER.AUM_BY_SCHEME, constants.REDIS_TIME_DURATIONS.THIRTY_DAYS, JSON.stringify(finalAumMapping));
        
        logger.info("✅ Sync Complete. Data stored in Redis.", finalAumMapping);
        return finalAumMapping;

    } catch (error: any) {
        logger.error("❌ AUM Sync Failed:", error.message);
        throw error;
    }
}

async function fetchAUMData() {
    let data = await redisClient.get(constants.REDIS_CACHE_KEY_HEADER.AUM_BY_SCHEME);
    if (data) {
        return JSON.parse(data);
    } else {
        let data = await syncCategorizedAum()
        return data;
    }
}

async function fetchAndCalculateAnalyticsDataMutualFund(schemeCode: string) {
    try {

        // 2. Fetch Full History
        const res = await axios.get(`https://api.mfapi.in/mf/${schemeCode}`);
        const history = res.data.data;
        const meta = res.data.meta;

        const currentNav = parseFloat(history[0].nav);
        const prevNav = parseFloat(history[1].nav);

        // 3. Helper for historical NAVs
        const getPastNav = (days: number) => {
            const index = Math.min(days, history.length - 1);
            return parseFloat(history[index].nav);
        };

        const getChartPoints = (days: number, step: number) => {
            const points = [];
            for (let i = Math.min(days, history.length - 1); i >= 0; i -= step) {
                points.push({
                    label: history[i].date,
                    value: parseFloat(history[i].nav)
                });
            }
            return points;
        };

        // 4. Calculate Trends
        const calcReturn = (pastNav: number, isLongTerm = false) => {
            if (isLongTerm) {
                // CAGR for 5Y (approx 1250 trading days)
                return parseFloat(((Math.pow(currentNav / pastNav, 1 / 5) - 1) * 100).toFixed(2));
            }
            // Absolute Return
            return parseFloat((((currentNav - pastNav) / pastNav) * 100).toFixed(2));
        };

        let analyticsData = {
            name: meta.scheme_name,
            schemeCode: schemeCode,
            nav: parseFloat(currentNav.toFixed(2)),
            changeValue: parseFloat((currentNav - prevNav).toFixed(4)),
            changePercent: parseFloat((((currentNav - prevNav) / prevNav) * 100).toFixed(2)),
            analytics: {
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_WEEK]: calcReturn(getPastNav(5)),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_MONTH]: calcReturn(getPastNav(22)),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.SIX_MONTH]: calcReturn(getPastNav(125)),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_YEAR]: calcReturn(getPastNav(250)),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.FIVE_YEAR]: calcReturn(getPastNav(1250), true)
            },
            charts: {
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_WEEK]: getChartPoints(5, 1),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_MONTH]: getChartPoints(22, 5),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.SIX_MONTH]: getChartPoints(125, 22),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.ONE_YEAR]: getChartPoints(250, 22),
                [MUTUAL_FUNDS_ANALYTICS_TIMELINE.FIVE_YEAR]: getChartPoints(1250, 63)
            },
            lastUpdated: new Date()
        }

        redisClient.setEx(`${constants.REDIS_CACHE_KEY_HEADER.MUTUAL_FUNDS_ANALYTICS_DATA}${schemeCode}`, constants.REDIS_TIME_DURATIONS.ONE_DAY, JSON.stringify(analyticsData));

        return analyticsData;
    } catch (error: any) {
        logger.error("❌ Mutual Analytics Failed:", error.message);
        throw error;
    }
}

async function fetchMutualFundsData(schemeCode: string) {
    let data = await redisClient.get(`${constants.REDIS_CACHE_KEY_HEADER.MUTUAL_FUNDS_ANALYTICS_DATA}${schemeCode}`);
    if (data) {
        return JSON.parse(data);
    } else {
        let data = await fetchAndCalculateAnalyticsDataMutualFund(schemeCode)
        return data;
    }
}

async function fetchMultipleMutualFundsData(schemeCodes: string[]) {
    if (!schemeCodes || schemeCodes.length === 0) return [];

    // 1. Prepare Redis keys
    const keys = schemeCodes.map(schemeCode => 
        `${constants.REDIS_CACHE_KEY_HEADER.MUTUAL_FUNDS_ANALYTICS_DATA}${schemeCode}`
    );

    // 2. Fetch all from Redis in one shot
    const cachedResults = await redisClient.mGet(keys);

    const finalData: any[] = [];
    const missingschemeCodes: string[] = [];

    // 3. Separate Hits from Misses
    cachedResults.forEach((cachedValue, index) => {
        if (cachedValue) {
            finalData.push(JSON.parse(cachedValue));
        } else {
            if (schemeCodes[index]) {
                missingschemeCodes.push(schemeCodes[index]);
            }
        }
    });

    // 4. Handle Cache Misses: Fetch and Calculate in parallel
    if (missingschemeCodes.length > 0) {
        logger.info(`☁️ Cache Miss for ${missingschemeCodes.length} funds. Fetching fresh data...`);
        
        const freshDataPromises = missingschemeCodes.map(schemeCode => 
            fetchAndCalculateAnalyticsDataMutualFund(schemeCode)
        );

        const freshResults = await Promise.all(freshDataPromises);
        
        // Filter out nulls and add to final list
        freshResults.forEach(data => {
            if (data) finalData.push(data);
        });
    }

    console.log(finalData)

    return finalData;
}

export { fetchAndCalculateAnalyticsDataMutualFund, fetchMutualFundsData, syncCategorizedAum, fetchAUMData, fetchMultipleMutualFundsData }