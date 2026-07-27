import DB from "../../utils/db";
import { NATURE_OF_ADDRESS } from "../../enums/investormasters";
import z from "zod";

const mongoose = DB.getInstance();

const AddressMasterSchema = new mongoose.Schema({
    addressMasterId: { type: String, required: false, unique: true },
    investorProfileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String, required: false },
    addressLine3: { type: String, required: false },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, required: true },
    countryCode: { type: String, required: true },
    postalCode: { type: String, required: true },
    natureOfAddress: { type: String, required: false, enum: Object.values(NATURE_OF_ADDRESS) },
    isVerified: { type: Boolean, required: false, default: false },
    isPrimary: { type: Boolean, required: false, default: false },
}, { timestamps: true })

const addressMasterModal = mongoose.model('address', AddressMasterSchema);
export default addressMasterModal;

export const CreateAddressValidateSchema = z.object({
  body: z.object({
    investorprofileId: z.string().min(2, 'Please provide a valid investor profile ID.'),
    addressObj: z.object({
        addressLine1: z.string().min(2, 'Please provide a valid address line 1.'),
        addressLine2: z.string().optional(),
        city: z.string().min(2, 'Please provide a valid city.'),
        state: z.string().min(2, 'Please provide a valid state.'),
        country: z.string().min(2, 'Please provide a valid country.'),
        countryCode: z.string().min(2, 'Please provide a valid country code.'),
        postalCode: z.string().min(2, 'Please provide a valid postal code.'),
        natureOfAddress: z.string().optional(),
        isPrimary: z.boolean().optional()
    })
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const createAddressesMaster = async (payload: any) => {
    const address = await addressMasterModal.create(payload);
    return address;
}

export const getAllAddresses = async () => {
    const addresses = await addressMasterModal.find({}).lean();
    return addresses;
}

export const getAddressesByInvestorProfile = async (investorProfileId: string) => {
    const IdObj = DB.getObjectId(investorProfileId);
    const addresses = await addressMasterModal.find({ investorProfileId: IdObj }).lean();
    return addresses;
}

export const getOneAddressByProfileId = async (investorProfileId: string) => {
    const IdObj = DB.getObjectId(investorProfileId);
    const address = await addressMasterModal.findOne({ investorProfileId: IdObj }).lean();
    return address;
}