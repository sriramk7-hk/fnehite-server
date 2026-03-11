import DB from "../../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../../constants";
import { SIP_FREQUENCY } from "../../enums/funds";
import { MANDATE_STATUS } from "../../enums/transaction";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const mandateSchema = new mongoose.Schema({

    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
    bankAccountId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.BANK_ACCOUNTS },
    
    mandateReferenceId: { type:  String }, // External ID from the bank/aggregator
    maxAmount: { type: mongoose.Schema.Types.Decimal128 },        // Limit per transaction
    frequency: { type: String, enum: Object.values(SIP_FREQUENCY) },
    status: { type: String, enum: Object.values(MANDATE_STATUS) },
    startDate: { type: Date },
    endDate: { type: Date },
    nextDebitDate: { type: Date }

}, { timestamps: true })

mandateSchema.plugin(paginate)

const MandateModel = mongoose.model(constants.RELATIONAL_DB_NAMES.MANDATES, mandateSchema);
export default MandateModel