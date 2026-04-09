import express from "express"
import { GetBankAccountsByInvestorProfile, CreateBankAccounts, UpdateBankAccounts, SetPrimaryBankAccount, DeleteBankAccount } from "../controller/bank-accounts"
import { CatchAsync } from "../utils/error-handler"
import { CreateBankAccountValidateSchema } from "../models/investormasters/bankaccountmaster"
import Validate from "../middleware/zod-validate"

const WITH_TOKEN = (router: express.Router) => {
    router.get("/get/bankaccounts/by/investor/:investorprofile", CatchAsync(GetBankAccountsByInvestorProfile))
    router.post("/create/bankaccount", CatchAsync(CreateBankAccounts))
    router.put("/update/bankaccount/:accountNumber", Validate(CreateBankAccountValidateSchema), CatchAsync(UpdateBankAccounts))
    router.patch("/update/bankaccount/primary/:bankId", CatchAsync(SetPrimaryBankAccount))
    router.delete("/delete/bankaccount/:bankId", CatchAsync(DeleteBankAccount))
}

export default { WITH_TOKEN }