import DB from "../../utils/db";
import paginate from "mongoose-paginate-v2"
import constants from "../../constants";
import { TRANSACTION_TYPE, TRANSACTION_STATUS } from "../../enums/transaction";

const mongoose = DB.getInstance();
const ObjectId = mongoose.Types.ObjectId;

const transactionSchema = new mongoose.Schema({

    orderId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.ORDERS, required: true },
    investorId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.INVESTOR_PROFILE },
    fundId: { type: ObjectId, ref: constants.RELATIONAL_DB_NAMES.FUNDS, required: true },
    
    //
    mfPurchaseReferenceId: { type: String },
    mfRedemptionReferenceId: { type: String },
    mfPurchasePlanReferenceId: { type: String },

    // Financial Details
    transactionType: { type: String, enum: Object.values(TRANSACTION_TYPE) },
    amount: { type: mongoose.Schema.Types.Decimal128 },
    navAtExecution: { type: mongoose.Schema.Types.Decimal128, default: 0 },
    
    // These are filled AFTER the AMC confirms allotment (usually T+1 or T+2)
    units: { type: mongoose.Schema.Types.Decimal128, default: 0 },
    nav: { type: mongoose.Schema.Types.Decimal128, default: 0 },

    allotmentDate: { type: Date },
    folioNumber: { type: String },
    externalRtaId: { type: String },  
    status: { type: String, enum: Object.values(TRANSACTION_STATUS) },
    placedAt: { type: Date, default: Date.now }
}, { timestamps: true })

transactionSchema.plugin(paginate)

transactionSchema.post('save', async function(doc) {
  if (doc.status === TRANSACTION_STATUS.SUCCESS) {
    const Holding = mongoose.model(constants.RELATIONAL_DB_NAMES.HOLDINGS);
    
    // Find the existing holding or create a new one
    await Holding.findOneAndUpdate(
      { investorId: doc.investorId, fundId: doc.fundId },
      { 
        $inc: { 
          totalUnits: doc.units, 
          investedAmount: doc.amount 
        },
        $set: { 
          lastUpdatedNav: doc.nav,
          lastNavDate: doc.allotmentDate 
        }
      },
      { upsert: true, new: true }
    );
  }
});

const TransactionModel = mongoose.model(constants.RELATIONAL_DB_NAMES.TRANSACTIONS, transactionSchema);
export default TransactionModel