import express from "express"
import { comparePassword } from "../utils/password"
import { getByUserID } from "../models/authorisationmanagement"
import HttpStatus from "http-status"
import { AppError } from "../utils/error-handler"
import constants from "../constants"
import { GenerateAcessToken, GenerateRefreshToken, VerifyToken } from "../utils/token-generation"
import jwt from "jsonwebtoken"

const Login = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const b = req.body
    
    let message: string = "User Doesn't Exists!"
    const existingUser = await getByUserID(b.userId)
    if (existingUser) {
        const isPasswordMatch = await comparePassword(b.password, existingUser.password)
        if (isPasswordMatch) {
            let access_token = GenerateAcessToken({userId: String(existingUser._id)})
            let refresh_token = GenerateRefreshToken({userId: String(existingUser._id)})
            existingUser.refereshToken = refresh_token
            existingUser.save()

            // For Web
            // res.cookie(constants.REFERSH_TOKEN, refersh_token, { httpOnly: true, secure: constants.COOKIES_SECURE, sameSite: 'strict', maxAge: constants.SEVEN_DAYS_MILLISECONDS });
            
            return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, token: access_token, refresh_token })
        }
        message = "Password Doesn't Match"
    }

    next(new AppError(message, HttpStatus.BAD_REQUEST));
}

const REFRESH_ACCESS_TOKEN = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
        const refreshToken = req.body.refersh_token;
        if (!refreshToken) {
            next(new AppError('Refresh token missing', HttpStatus.BAD_REQUEST));
            return;
        }

        let id = VerifyToken(refreshToken)
        let access_token = GenerateAcessToken({userId: id})
        return res.status(HttpStatus.OK).send({ status: constants.SUCCESS, token: access_token })

    }  catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            next(new AppError(error.message, HttpStatus.UNAUTHORIZED));
            throw new Error(error.message);
        } 
        if (error instanceof jwt.JsonWebTokenError) {
            next(new AppError(error.message, HttpStatus.UNAUTHORIZED));
            throw new Error(error.message);
        }

        throw error;
    }

}

export { Login, REFRESH_ACCESS_TOKEN }
