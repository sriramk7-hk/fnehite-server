import express from 'express';
import { SendOtp, VerifyOtp } from '../controller/otp';
import { CatchAsync } from '../utils/error-handler';

const WITHOUT_TOKEN = (router: express.Router) => {
    router.post('/otp/send', CatchAsync(SendOtp));
    router.post('/otp/verify', CatchAsync(VerifyOtp));
};

export default { WITHOUT_TOKEN };
