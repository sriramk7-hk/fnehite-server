import express from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import constants from "../constants";
import { getCountries, getStates, getAMCs, getPincodeInformation, getIFSCInformation } from "../utils/rta-gateway"

const GetCountries = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const countries = await getCountries()
    
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: {countries} });
}

const GetStates = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const states = await getStates()
    
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: {states} });
}

const GetAMCs = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const amcs = await getAMCs()
    
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: {amcs} });
}

const GetPinCodeInformation = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const pincode = req.params.pincode as string
    const pincodeInformation = await getPincodeInformation(pincode)
    
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: {pincodeInformation} });
}

const GetIFSCInformation = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ifsc = req.params.ifsc as string
    const ifscInformation = await getIFSCInformation(ifsc)
    
    res.status(HttpStatus.OK).send({ message: constants.SUCCESS, data: {ifscInformation} });
}

export { GetCountries, GetStates, GetAMCs, GetPinCodeInformation, GetIFSCInformation }
