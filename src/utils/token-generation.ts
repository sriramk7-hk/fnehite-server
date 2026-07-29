import jwt from "jsonwebtoken"
import { StringValue } from "ms";


const GenerateAcessToken = (payload: { userId: string }): string => {
    const issuer: string = process.env.TOKEN_ISSUER || 'app';
    const algorithm: jwt.Algorithm = (process.env.TOKEN_ALGORITHM as jwt.Algorithm) || 'HS256';
    const access_secret: string | undefined = process.env.ACCESS_SECRET;
    if (!access_secret) {
        throw new Error('ACCESS_SECRET environment variable is not configured.');
    }

    const expiresIn: StringValue | number = (process.env.ACCESS_EXPIRES_IN || '15m') as StringValue | number;

    const tokenPayload = { 
        user: payload.userId 
    };
    
    const options: jwt.SignOptions = {
        algorithm: algorithm, 
        expiresIn: expiresIn, 
        issuer: issuer,
        subject: payload.userId, 
    };

    return jwt.sign(tokenPayload, access_secret, options);
};

const GenerateRefreshToken = (payload: { userId: string }): string => {
    const issuer: string = process.env.TOKEN_ISSUER || 'app';
    const algorithm: jwt.Algorithm = (process.env.TOKEN_ALGORITHM as jwt.Algorithm) || 'HS256';
    const referesh_secret: string | undefined = process.env.REFRESH_SECRET;
    if (!referesh_secret) {
        throw new Error('REFRESH_SECRET environment variable is not configured.');
    }
    
    const expiresIn: StringValue | number = (process.env.REFRESH_EXPIRES_IN || '15m') as StringValue | number;

    const tokenPayload = { 
        user: payload.userId 
    };
    
    const options: jwt.SignOptions = {
        algorithm: algorithm, 
        expiresIn: expiresIn, 
        issuer: issuer,
        subject: payload.userId, 
    };

    return jwt.sign(tokenPayload, referesh_secret, options);
};

interface RefreshTokenPayload extends jwt.JwtPayload {
    userId: string;
}

const VerifyToken = (refreshToken: string): string => {
    const referesh_secret: string | undefined = process.env.REFRESH_SECRET;
    if (!referesh_secret) {
        throw new Error('REFRESH_SECRET environment variable is not configured.');
    }

    const decoded = jwt.verify(refreshToken, referesh_secret) as RefreshTokenPayload;
    if (!decoded.user) {
        throw new jwt.JsonWebTokenError('Missing required claims: userId');
    }
    return decoded.user;
}

export type ContactTarget = 'email' | 'phone';

interface ContactVerificationClaims extends jwt.JwtPayload {
    target: ContactTarget;
    value: string;
}

const getContactVerificationSecret = (): string => {
    const secret = process.env.CONTACT_VERIFICATION_SECRET || process.env.ACCESS_SECRET;
    if (!secret) {
        throw new Error('CONTACT_VERIFICATION_SECRET (or ACCESS_SECRET) environment variable is not configured.');
    }
    return secret;
};

const SignContactVerificationToken = (payload: { target: ContactTarget; value: string }): string => {
    const secret = getContactVerificationSecret();
    const issuer: string = process.env.TOKEN_ISSUER || 'app';
    const algorithm: jwt.Algorithm = (process.env.TOKEN_ALGORITHM as jwt.Algorithm) || 'HS256';
    const expiresIn: StringValue | number = (process.env.CONTACT_VERIFICATION_EXPIRES_IN || '15m') as StringValue | number;

    return jwt.sign({ target: payload.target, value: payload.value }, secret, {
        algorithm,
        expiresIn,
        issuer,
        audience: 'contact-verification',
    });
};

const VerifyContactVerificationToken = (token: string, expected: { target: ContactTarget; value: string }): boolean => {
    const secret = getContactVerificationSecret();
    try {
        const decoded = jwt.verify(token, secret, { audience: 'contact-verification' }) as ContactVerificationClaims;
        return decoded.target === expected.target && decoded.value === expected.value;
    } catch {
        return false;
    }
};

export { GenerateAcessToken, GenerateRefreshToken, VerifyToken, SignContactVerificationToken, VerifyContactVerificationToken }