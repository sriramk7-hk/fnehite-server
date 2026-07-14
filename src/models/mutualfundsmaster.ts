import DB from "../utils/db";
import constants from "../constants";
import paginate from "mongoose-paginate-v2"
import { INDIVIDUAL_FUNDS, BUNDLE_FUNDS } from "../preload/fund"
import fintechPrimitives from "../constants/fintech-primitives"
import { FintechPrimitivesServiceClient } from "../utils/axios"
import { FUND_PACKAGE, FUND_CATEGORY, FUND_SUB_CATEGORY, FUND_TYPE, FUND_OPTION, IDCW_OPTION, TRANSACTION_TYPE, SIP_FREQUENCY } from "../enums/funds";
import AMCMaster from "./amcmaster"
import { logger } from "../utils/logger"
import { globalDecimalTransformer } from '../plugin/decimal-transform';

const mongoose = DB.getInstance();

const StockSchema = new mongoose.Schema({
  stockName: { type: String, required: true },
  isin: { type: String },
  weightage: { type: Number, required: true },
}, { timestamps: false, _id: false });

const BundleSchema = new mongoose.Schema({
  fundId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: constants.RELATIONAL_DB_NAMES.FUNDS
  },
  percentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  }
})

const ThresholdsSchema = new mongoose.Schema({
  type: { type: String, enum: Object.values(TRANSACTION_TYPE) },
  frequency: { type: String, enum: Object.values(SIP_FREQUENCY) },
  amountMin: { type: mongoose.Schema.Types.Decimal128 },
  additionalAmountMin: { type: mongoose.Schema.Types.Decimal128 },
  amountMax: { type: mongoose.Schema.Types.Decimal128 },
  additionalAmountMax: { type: mongoose.Schema.Types.Decimal128 },
  amountMultiples: { type: mongoose.Schema.Types.Decimal128 },
  additionalAmountMultiples: { type: mongoose.Schema.Types.Decimal128 },
  installmentsMin: { type: mongoose.Schema.Types.Decimal128 },
  unitsMin: { type: mongoose.Schema.Types.Decimal128 },
  unitsMax: { type: mongoose.Schema.Types.Decimal128 },
  unitMultiples: { type: mongoose.Schema.Types.Decimal128 },
  dates: { type: Array }
})

const MutualFundMasterSchema = new mongoose.Schema({
  amcId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.AMCS },
  fundName: { type: String, required: true, trim: true },
  schemeName: { type: String, required: false, trim: true },
  amfiId: { type: String, required: false, trim: true },
  bundleId: { type: String, index: { unique: true, sparse: true } },
  isin: {
    type: String, uppercase: true,
    index: {
      unique: true,
      sparse: true // Vital: Allows multiple 'null' ISINs for bundles
    }
  },
  isActive: { type: Boolean, default: true },
  category: { type: String, enum: Object.values(FUND_CATEGORY) },
  subCategory: {
    type: String, enum: Object.values(FUND_SUB_CATEGORY),
  },
  fundType: { type: String, enum: Object.values(FUND_TYPE) },
  option: { type: String, enum: Object.values(FUND_OPTION) },
  idcwOption: { type: String, enum: Object.values(IDCW_OPTION) },
  isCustomized: { type: Boolean, default: false },
  customizedFromFundId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, default: null },
  package: { type: String, enum: Object.values(FUND_PACKAGE), required: true, default: FUND_PACKAGE.INDIVIDUAL },
  underlyingStocks: [StockSchema],
  bundleConstituents: [BundleSchema],
  thresholds: [ThresholdsSchema]
}, { timestamps: true });

MutualFundMasterSchema.pre('save', function (next) {
  if (this.package === FUND_PACKAGE.BUNDLE && this.bundleConstituents.length > 0) {
    const total = this.bundleConstituents.reduce((sum, item) => sum + item.percentage, 0);
    if (Math.abs(total - 100) > 0.01) {
      return next(new Error('Total bundle percentage must equal 100%'));
    }
  }
  next();
});

MutualFundMasterSchema.plugin(paginate)
MutualFundMasterSchema.plugin(globalDecimalTransformer);
ThresholdsSchema.plugin(globalDecimalTransformer);

const mutualFundMasterModal = mongoose.model(constants.RELATIONAL_DB_NAMES.FUNDS, MutualFundMasterSchema);
export default mutualFundMasterModal;

export async function getFundByBundleId(bundleId: string) {
  return await mutualFundMasterModal.findOne({ package: FUND_PACKAGE.BUNDLE, bundleId, isActive: true })
    .populate({
      path: "bundleConstituents.fundId",
      select: "-_id -__v -createdAt -updatedAt -fundName ",
      populate: {
        path: "amcId",
        select: "name code image -_id"
      }
    })
    .select('-__v -createdAt -updatedAt').lean();
}

export async function getIndividualMutualFunds() {
  const funds = await mutualFundMasterModal.find({ package: FUND_PACKAGE.INDIVIDUAL, isActive: true }).populate('amcId', 'name code image -_id').select('-__v -createdAt -updatedAt').lean();
  return funds;
}

export async function getPaginatedIndividualMutualFunds(params: {
  page: number;
  limit: number;
  search?: string;
  subCategory?: string;
  sortBy?: 'name';
  sortDir?: 'asc' | 'desc';
}) {
  const { page, limit, search, subCategory, sortBy = 'name', sortDir = 'asc' } = params;

  const query: Record<string, unknown> = { package: FUND_PACKAGE.INDIVIDUAL, isActive: true };
  if (subCategory && (Object.values(FUND_SUB_CATEGORY) as string[]).includes(subCategory)) {
    query.subCategory = subCategory;
  }
  if (search && search.trim().length > 0) {
    query.schemeName = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }

  const sortField = sortBy === 'name' ? 'schemeName' : 'schemeName';
  const sortSpec: Record<string, 1 | -1> = { [sortField]: sortDir === 'desc' ? -1 : 1 };

  const skip = Math.max(0, (page - 1) * limit);

  const [funds, total] = await Promise.all([
    mutualFundMasterModal
      .find(query)
      .populate('amcId', 'name code image -_id')
      .select('-__v -createdAt -updatedAt')
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .lean(),
    mutualFundMasterModal.countDocuments(query),
  ]);

  return { funds, total, hasMore: skip + funds.length < total };
}

export async function getBundleMutualFunds() {
  const funds = await mutualFundMasterModal.find({ package: FUND_PACKAGE.BUNDLE, isActive: true })
    .populate({
      path: "bundleConstituents.fundId",
      select: "-_id -__v -createdAt -updatedAt -fundName ",
      populate: {
        path: "amcId",
        select: "name code image -_id"
      }
    })
    .select('-__v -createdAt -updatedAt').lean();


  return funds;
}

export async function getFundsByIds(fundIds: string[]) {
  const funds = await mutualFundMasterModal.find({ _id: { $in: fundIds } }).select('-__v -createdAt -updatedAt').lean();
  return funds;
}

export async function getFundByISIN(isin: string) {
  if (!isin) return null;
  const iso = isin.toUpperCase();
  const fund = await mutualFundMasterModal.findOne({ isin: iso }).select('-__v -createdAt -updatedAt').lean();
  return fund;
}

export async function getIndividualFunds() {
  const fund = await mutualFundMasterModal.find({ package: FUND_PACKAGE.INDIVIDUAL }).select('-__v -createdAt -updatedAt').lean();
  return fund;
}

export async function AddPreloadedIndividualMutualFunds() {
  try {

    const individualFunds = await mutualFundMasterModal.find({ package: FUND_PACKAGE.INDIVIDUAL });
    const amcs = await AMCMaster.find({});

    const amcsMap = new Map()
    amcs.map((val) => amcsMap.set(val.code, val))

    const individualFundsMap = new Map()
    individualFunds.map((val) => individualFundsMap.set(val.isin, val._id))
    const newindividualFunds = []

    for (const fund of INDIVIDUAL_FUNDS) {
      const existingFund = individualFundsMap.get(fund.isin);
      if (!existingFund) {
        const amc = amcsMap.get(fund.amc);
        if (amc) {
          let res = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_FUND_INFORMATION(fund.isin))
          let resV1 = await FintechPrimitivesServiceClient.get(fintechPrimitives.ENDPOINTS.GET_FUND_INFORMATION_V1(fund.isin))
          let fundInfo = res.data
          let fundInfoV1 = resV1.data
          if (fundInfo && fundInfo.mf_scheme && fundInfo.mf_fund && fundInfoV1) {
            newindividualFunds.push({
              amcId: amc._id,
              fundName: fundInfo.mf_fund.name,
              schemeName: fundInfo.mf_scheme.name,
              amfiId: fundInfoV1.amfi_code || "",
              isin: fund.isin,
              category: fund.category,
              subCategory: fund.subCategory,
              isActive: fundInfo.active,
              fundType: fundInfo.type,
              isCustomized: false,
              package: FUND_PACKAGE.INDIVIDUAL,
              option: fundInfo.option,
              idcwOption: fundInfo.idcw_option,
              thresholds: fundInfo.thresholds && fundInfo.thresholds.length > 0 ? fundInfo.thresholds.map((threshold: any) => {
                const mapped: any = {};
                if (threshold.type !== undefined) mapped.type = threshold.type;
                if (threshold.frequency !== undefined) mapped.frequency = threshold.frequency;
                if (threshold.amount_min !== undefined) mapped.amountMin = threshold.amount_min;
                if (threshold.additional_amount_min !== undefined) mapped.additionalAmountMin = threshold.additional_amount_min;
                if (threshold.amount_max !== undefined) mapped.amountMax = threshold.amount_max;
                if (threshold.additional_amount_max !== undefined) mapped.additionalAmountMax = threshold.additional_amount_max;
                if (threshold.amount_multiples !== undefined) mapped.amountMultiples = threshold.amount_multiples;
                if (threshold.additional_amount_multiples !== undefined) mapped.additionalAmountMultiples = threshold.additional_amount_multiples;
                if (threshold.installments_min !== undefined) mapped.installmentsMin = threshold.installments_min;
                if (threshold.units_min !== undefined) mapped.unitsMin = threshold.units_min;
                if (threshold.units_max !== undefined) mapped.unitsMax = threshold.units_max;
                if (threshold.unit_multiples !== undefined) mapped.unitMultiples = threshold.unit_multiples;
                if (threshold.dates !== undefined) mapped.dates = threshold.dates;
                return mapped;
              }) : []
            });
          }
        }
      }
    }

    await mutualFundMasterModal.insertMany(newindividualFunds)
  } catch (error) {
    logger.error("Error adding preloaded mutual funds:", error);
  }
}

export async function AddPreloadedBundleMutualFunds() {
  try {

    const individualFunds = await mutualFundMasterModal.find({ package: FUND_PACKAGE.INDIVIDUAL });
    const bundFunds = await mutualFundMasterModal.find({ package: FUND_PACKAGE.BUNDLE });
    const individualFundsMap = new Map()
    const bundleFundsMap = new Map()
    const newBundleFunds = []

    individualFunds.map((val) => individualFundsMap.set(val.isin, val._id))
    bundFunds.map((val) => bundleFundsMap.set(val.bundleId, true))

    for (const fund of BUNDLE_FUNDS) {
      const existingBundle = bundleFundsMap.get(fund.id)
      if (!existingBundle) {
        newBundleFunds.push({
          bundleId: fund.id,
          fundName: fintechPrimitives.FUND_BASKET,
          schemeName: fund.name,
          package: FUND_PACKAGE.BUNDLE,
          isActive: true,
          bundleConstituents: fund.constituents && fund.constituents.length > 0 ? fund.constituents.map((val) => {
            let existingFundId = individualFundsMap.get(val.isin)
            if (existingFundId) {
              return { fundId: existingFundId, percentage: val.percentage }
            }

          }) : []
        })
      }
    }

    await mutualFundMasterModal.insertMany(newBundleFunds)
  } catch (error) {
    logger.error("Error adding preloaded mutual funds:", error);
  }
}
