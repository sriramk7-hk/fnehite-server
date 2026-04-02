import DB from "../../utils/db";
import { REPORT_TYPE } from "../../enums/investormasters";
import constants from "../../constants";
import { FUND_CATEGORY } from "../../enums/funds";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId

const InvestorGains = new mongoose.Schema({
    investedAmount: { type: Number, required: false },
    currentValue: { type: Number, required: false },
    unrealizedGain: { type: Number, required: false },
    absoluteReturn: { type: Number, required: false },
    cagr: { type: Number, required: false },
    xirr: { type: Number, required: false }
})

const FundSchemeWiseAum = new mongoose.Schema({
    [FUND_CATEGORY.EQUITY]: { type: Number, default: 0 },
    [FUND_CATEGORY.HYBRID]: { type: Number, default: 0 },
    [FUND_CATEGORY.DEBT]: { type: Number, default: 0 },
    [FUND_CATEGORY.LIQUID]: { type: Number, default: 0 },
    [FUND_CATEGORY.SOLUTION_ORIENTED]: { type: Number, default: 0 },
    [FUND_CATEGORY.OTHER]: { type: Number, default: 0 },
})

const SchemeWiseReturns = new mongoose.Schema({
    isin: { type: String },
    schemeName: { type: String },
    planType: { type: String },
    investmentOption: { type: String },
    asOn: { type: Date },
    nav: { type: Number },
    investedAmount: { type: Number },
    currentValue: { type: Number },
    unrealizedGain: { type: Number },
    absoluteReturn: { type: Number },
    averageBuyingValue: { type: Number },
    units: { type: Number },
    xirr: { type: Number }
})

const ReportSchema = new mongoose.Schema({
    mfInvestmentAccountId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTMENT_ACCOUNT },
    reportType: { type: String, required: true, enum: Object.values(REPORT_TYPE) },
    investaccountGains: { type: InvestorGains, default: {} },
    schemeWiseReturns: { type: [SchemeWiseReturns], default: [] },
    fundSchemeWiseAum: { type: FundSchemeWiseAum, default: {} },
}, { timestamps: true })

const ReportModal = mongoose.model('reports', ReportSchema);
export default ReportModal;

export const updateReportByMFInvestmentAccount = async (id: string, updateObj: Record<string, any>) => {
    let updated = await ReportModal.findOneAndUpdate({ mfInvestmentAccountId: id }, { $set: updateObj }, { new: true, upsert: true });
    return updated;
}

export const updateInvestmentAccountReportByMFInvestmentAccount = async (id: string, updateObj: Record<string, any>) => {
    let updated = await ReportModal.findOneAndUpdate({ mfInvestmentAccountId: id, reportType: REPORT_TYPE.MF_INVESTMENT_ACCOUNT_WISE_RETURNS }, { $set: updateObj }, { new: true, upsert: true });
    return updated;
}

export const updateSchemeWiseReturnsByMFInvestmentAccount = async (id: string, updateObj: Record<string, any>) => {
    let updated = await ReportModal.findOneAndUpdate({ mfInvestmentAccountId: id, reportType: REPORT_TYPE.SCHEME_WISE_RETURNS }, { $set: updateObj }, { new: true, upsert: true });
    return updated;
}

export const updateReportById = async (id: string, updateObj: Record<string, any>) => {
    let updated = await ReportModal.findOneAndUpdate({ _id: id }, { $set: updateObj }, { new: true, upsert: true });
    return updated;
}

export const getReportById = async (id: string) => {
    let report = await ReportModal.findOne({ _id: id });
    return report;
}

export const getInvestmentAccountReportsByMFInvestmentAccountIds = async (mfInvestmentAccountIds: string[]) => {
    let objIds = mfInvestmentAccountIds.map((id: string) => DB.getObjectId(id))
    let reports = await ReportModal.find({ mfInvestmentAccountId: { $in: objIds }, reportType: REPORT_TYPE.MF_INVESTMENT_ACCOUNT_WISE_RETURNS });
    return reports;
}

export const getSchemeWiseReportsByMFInvestmentAccountIds = async (mfInvestmentAccountIds: string[]) => {
    let objIds = mfInvestmentAccountIds.map((id: string) => DB.getObjectId(id))
    let reports = await ReportModal.find({ mfInvestmentAccountId: { $in: objIds }, reportType: REPORT_TYPE.SCHEME_WISE_RETURNS });
    return reports;
}

export const getFundSchemeWiseAum = async () => {
    let report = await ReportModal.findOne({ reportType: REPORT_TYPE.FUND_SCHEME_WISE_AUM });
    return report;
}

export const createReport = async (report: Record<string, any>) => {
    let created = await ReportModal.create(report);
    return created;
}