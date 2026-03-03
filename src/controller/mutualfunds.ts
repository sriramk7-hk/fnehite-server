import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";

const GetIndividualMutualFunds = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    
    

    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, mutualFunds: [] })
}