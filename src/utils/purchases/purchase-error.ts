import { isAxiosError } from 'axios';
import HttpStatus from 'http-status';
import { AppError } from '../error-handler';

type ProviderValidationError = {
    error?: {
        message?: unknown;
        errors?: { field?: unknown; message?: unknown }[];
    };
};

/** Expose provider validation details without exposing authentication or server errors. */
export function toPurchaseError(error: unknown, fallback: string): Error {
    if (error instanceof AppError) return error;
    if (isAxiosError<ProviderValidationError>(error) &&
        (error.response?.status === HttpStatus.BAD_REQUEST ||
            error.response?.status === HttpStatus.UNPROCESSABLE_ENTITY)) {
        const validation = error.response.data?.error;
        const details = Array.isArray(validation?.errors)
            ? validation.errors.flatMap((entry) => {
                if (!entry || typeof entry.message !== 'string' || !entry.message.trim()) return [];
                const field = typeof entry.field === 'string' && entry.field ? `${entry.field}: ` : '';
                return [`${field}${entry.message.trim()}`];
            })
            : [];
        const message = details.join('; ') ||
            (typeof validation?.message === 'string' && validation.message.trim()) || fallback;
        return new AppError(message, HttpStatus.BAD_REQUEST);
    }
    return new Error(fallback);
}
