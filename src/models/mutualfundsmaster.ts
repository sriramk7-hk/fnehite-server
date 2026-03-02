import DB from "../utils/db";
import constants from "../constants";
import paginate from "mongoose-paginate-v2"
import { FUND_PACKAGE, FUND_CATEGORY, FUND_SUB_CATEGORY, FUND_TYPE, FUND_OPTION, IDCW_OPTION, TRANSACTION_TYPE, SIP_FREQUENCY } from "../enums/funds";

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
  amcId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.AMCS }
  fundName: { type: String, required: true, trim: true },
  schemeName: { type: String, required: false, trim: true },
  isin: { type: String, uppercase: true,
    index: {
      unique: true,
      sparse: true // Vital: Allows multiple 'null' ISINs for bundles
    }
  },
  isActive: {  type: Boolean, default: true },
  category: { type: String, required: true,
    enum: Object.values(FUND_CATEGORY),
    default: FUND_CATEGORY.EQUITY
  },
  subCategory: {
    type: String,
    required: true,
    enum: Object.values(FUND_SUB_CATEGORY),
  },
  fundType: { type: String, enum: Object.values(FUND_TYPE) },
  option: { type: String, enum: Object.values(FUND_OPTION) },
  idcwOption: { type: String, enum: Object.values(IDCW_OPTION) },
  isCustomized: { type: Boolean, default: false },
  customizedFromFundId: { type: mongoose.Schema.Types.ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, default: null },
  package: { type: String, enum: Object.values(FUND_PACKAGE), required: true, default: 'individual' },
  underlyingStocks: [StockSchema],
  bundleConstituents: [BundleSchema],
  thresholds: [ThresholdsSchema]
}, { timestamps: true });

MutualFundMasterSchema.pre('save', function(next) {
  if (this.type === FUND_TYPE.BUNDLE && this.bundleConstituents.length > 0) {
    const total = this.bundleConstituents.reduce((sum, item) => sum + item.percentage, 0);
    if (Math.abs(total - 100) > 0.01) {
      return next(new Error('Total bundle percentage must equal 100%'));
    }
  }
  next();
});

MutualFundMasterSchema.plugin(paginate)

const mutualFundMasterModal = mongoose.model('mutualfund', MutualFundMasterSchema);
export default mutualFundMasterModal;


