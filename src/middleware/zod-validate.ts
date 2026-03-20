import { Request, Response, NextFunction } from 'express';
import { ZodObject, ZodError } from 'zod';
import HttpStatus from 'http-status';
import constants from '../constants';
import z from "zod"
import { getFirstZodError } from '../utils/error-handler';

const validate = (schema: ZodObject) => async (req: Request, res: Response, next: NextFunction) => {
    try {

        console.log("Request Body:", req.body);
        const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });

        if (!result.success) {

            return res.status(HttpStatus.BAD_REQUEST).json({ status: constants.ERROR, message: getFirstZodError(result.error), error: "Validation Error" });
        }
        
        return next();
    } catch (error) {
        if (error instanceof ZodError) { 
            return res.status(HttpStatus.BAD_REQUEST).json({ status: constants.ERROR, message: error.issues});
        }
        
        // Handle other unexpected errors
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ status: constants.ERROR, message: 'Internal Server Error' });
    }
};

export default validate;


export const PASSWORD_VALIDATION = z.string().min(8, 'Password must be at least 8 characters.').max(100).refine(
                                    (password: string) => /[A-Z]/.test(password), 'Password must contain at least one uppercase letter.'
                                   )
