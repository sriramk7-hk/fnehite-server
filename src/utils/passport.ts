import * as jwt from 'jsonwebtoken';
import passport, { use } from 'passport';
import { Request, Response, NextFunction } from 'express';
import HttpStatus from 'http-status';
import { AppError } from './error-handler';
import { getUserInfoByAuthId } from '../models/authorisationmanagement';
import { getProfileByUserId } from '../models/investormasters/investorprofilemaster';

import { Strategy as JwtStrategy, ExtractJwt, StrategyOptions } from 'passport-jwt';

interface AccessTokenPayload extends jwt.JwtPayload {
    user: string;
}


const init = (passport: passport.PassportStatic) => {

    const access_secret: string | undefined = process.env.ACCESS_SECRET;
    const issuer: string = process.env.TOKEN_ISSUER || 'app';
    
    if (!access_secret) {
        throw new Error('ACCESS_SECRET environment variable is not configured.');
    }

    const opts: StrategyOptions = {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: access_secret,
        issuer: issuer,
    };

    passport.use(new JwtStrategy(opts, async (jwt_payload: AccessTokenPayload, done) => {
        try {
            const user = await getUserInfoByAuthId(jwt_payload.user);
            
            if (user) {
                const ui: any = (user as any).userInfo;
                const investorProfile = await getProfileByUserId(ui?._id);
                let userInfo = {
                    id: jwt_payload.user,
                    is_active: true,
                    userInfoId: ui?._id,
                    clientId: ui?.clientId,
                    investorProfileId: investorProfile?._id
                };
                return done(null, userInfo);
            } else {
                return done(null, false, "User found in token but not in record");
            }
            
        } catch (err) {
            return done(err, false);
        }
    }));

    return passport;
};

const JWTpassport = (passport: passport.PassportStatic) => (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate('jwt', { session: false }, (err: Error, userInfo: any, message: any) => {
        if (err) {
            return next(new AppError(message, HttpStatus.UNAUTHORIZED));
        }

        if (userInfo) {
            req.user = userInfo
            return next();
        } else {
            return next(new AppError(JSON.parse(JSON.stringify(message)).message, HttpStatus.UNAUTHORIZED));
        }
    })(req, res, next);
}

export default { init, JWTpassport };
