import { Request, Response, NextFunction } from 'express';
import HttpStatus from 'http-status';
import constants from '../constants';
import { logger } from './logger';
import z from "zod"

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<any>;

const CatchAsync = (fn: AsyncRequestHandler) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};


class AppError extends Error {
  public statusCode: number;
  public status: string;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? constants.FAIL : constants.ERROR;
    this.isOperational = `${statusCode}`.startsWith('4') ? true : false;

    Error.captureStackTrace(this, this.constructor);
  }
}

const GlobalErrorHandler = ( err: Error & Partial<AppError>,  req: Request, res: Response, next: NextFunction ) => {
  err.statusCode = err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
  err.status = err.status || 'error';

  if (err.isOperational) {
    logger.error(`${constants.ERROR_TYPES.OPERATIONAL_ERROR} - ${err.message}`)
    return res.status(err.statusCode).send({ status: err.status, message: err.message });
  } 
  
  logger.error(`${constants.ERROR_TYPES.PROGRAMMING_ERROR} - ${err.stack}`)
  
  if (process.env.NODE_ENV === constants.DEVELOPMENT) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ status: constants.ERROR, message: err.message, error: err, stack: err.stack });
  }
  
  return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ status: constants.ERROR, message: 'Internal Error. Try Again some time later' });
};


function parseZodToFieldArray(err: z.ZodError): Record<string, string[]> {
  const flattened = z.flattenError(err);
  const fieldErrors = flattened.fieldErrors as Record<string, string[] | undefined>;
  const formErrors = flattened.formErrors ?? [];

  const out: Record<string, string[]> = {};

  Object.entries(fieldErrors).forEach(([key, errors]) => {
    if (Array.isArray(errors) && errors.length > 0) {
      out[key] = errors;
    }
  });

  if (formErrors.length > 0) {
    out["_form"] = formErrors;
  }

  return out;
}

function getFirstZodError(err: z.ZodError): string {
  const issue = err.issues[0];
  return issue?.message ?? "Validation error";
}


export { CatchAsync, AppError, GlobalErrorHandler, parseZodToFieldArray, getFirstZodError };