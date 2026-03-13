import DB from "../utils/db";
import z from "zod";
import { VERIFICATION_STATUS } from "../enums/verification";
import constants from "../constants";

const mongoose = DB.getInstance();

const VerificationTransactionSchema = new mongoose.Schema({
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    pan: {
        value: { type: String, required: false },
        status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
        errorCode: { type: String, required: false },
        errorReason: { type: String, required: false },
    },
    bank: { 
        accountNumber: { type: String, required: false },
        ifsc: { type: String, required: false },
        status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
        errorCode: { type: String, required: false },
        errorReason: { type: String, required: false },
    },
    name: { 
        value: { type: String, required: false },
        status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
        errorCode: { type: String, required: false },
        errorReason: { type: String, required: false },
    },
    dob: { 
        value: { type: Date, required: false },
        status: { type: String, enum: Object.values(VERIFICATION_STATUS), required: false },
        errorCode: { type: String, required: false },
        errorReason: { type: String, required: false },
    },
    cybrillaId: { type: String, required: false },
    status: { type: String, required: false, enum: Object.values(VERIFICATION_STATUS), default: VERIFICATION_STATUS.CREATED },
    errorCode: { type: String, required: false },
    errorReason: { type: String, required: false },
}, { timestamps: true })

const VerificationTransactionModel = mongoose.model(constants.RELATIONAL_DB_NAMES.VERIFICATION_TRANSACTIONS || 'verificationtransactions', VerificationTransactionSchema);
export default VerificationTransactionModel;

async function createVerificationTransaction(obj: Record<string, any>) {
    return await VerificationTransactionModel.create(obj);
}

async function findVerificationByInvestorAndIdentifiers(investorProfileId: string, identifiers: Record<string, any>) {
    console.log(identifiers)
    const query: any = { investorProfileId: DB.getObjectId(investorProfileId) };
    if (identifiers.pan) query["pan.value"] = identifiers.pan;
    if (identifiers.accountNumber) query["bank.accountNumber"] = identifiers.accountNumber;
    console.log("Querying verification transaction with:", query);
    return await VerificationTransactionModel.findOne(query);
}

async function updateVerificationTransaction(id: string, updateObj: Record<string, any>) {
    let toUpdate: Record<string, any> = {};

    if (updateObj.pan) toUpdate.pan = updateObj.pan;
    if (updateObj.bank) toUpdate.bank = updateObj.bank;
    if (updateObj.cybrillaId) toUpdate.cybrillaId = updateObj.cybrillaId;
    if (updateObj.status) toUpdate.status = updateObj.status;
    if (updateObj.errorCode) toUpdate.errorCode = updateObj.errorCode;
    if (updateObj.errorReason) toUpdate.errorReason = updateObj.errorReason;
    if (updateObj.name) toUpdate.name = updateObj.name;
    if (updateObj.dob) toUpdate.dob = updateObj.dob;

    return await VerificationTransactionModel.findOneAndUpdate({ _id: id }, toUpdate, { new: true });
}

export { createVerificationTransaction, findVerificationByInvestorAndIdentifiers, updateVerificationTransaction };
