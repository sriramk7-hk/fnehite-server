import express from "express"
import users from "./users";
import authorisation from "./authorisation";
import passport from "passport";
import passportHelper from "../utils/passport";
import masterData from "./master-data";
import preverification from "./preverification";
import mutualfunds from "./mutual-funds"
import investor from "./investor";
import bankAccounts from "./bank-accounts";
import holdings from "./holdings"
import transactions from "./transactions"
import mandate from "./mandate"
import addresses from "./address"
import goals from "./goals"
import memory from "./memory"
import contacts from "./contacts"
import cart from "./cart"
import otp from "./otp"


const WITH_TOKEN = (JWTpassportInstance: passport.PassportStatic): express.Router => {
    const router = express.Router()
    router.use(passportHelper.JWTpassport(JWTpassportInstance))
    users(router)
    preverification.WITH_TOKEN(router)
    mutualfunds.WITH_TOKEN(router)
    investor.WITH_TOKEN(router)
    bankAccounts.WITH_TOKEN(router)
    holdings.WITH_TOKEN(router)
    transactions.WITH_TOKEN(router)
    mandate.WITH_TOKEN(router)
    addresses.WITH_TOKEN(router)
    goals.WITH_TOKEN(router)
    memory.WITH_TOKEN(router)
    contacts.WITH_TOKEN(router)
    cart.WITH_TOKEN(router)
    return router;
}

const WITH_OUT_TOKEN = (): express.Router => {
    const router = express.Router()
    authorisation.WITHOUT_TOEKN(router)
    masterData.WITHOUT_TOKEN(router)
    otp.WITHOUT_TOKEN(router)
    return router;
}

export default { WITH_TOKEN, WITH_OUT_TOKEN }