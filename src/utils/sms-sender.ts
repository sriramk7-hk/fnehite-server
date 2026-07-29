import axios from 'axios';
import { ProviderError } from './email-sender';
import { logger } from './logger';

export type SmsMessage = {
    phone: string;
    body: string;
    code?: string;
};

export interface SmsSender {
    send(msg: SmsMessage): Promise<void>;
}

const FAST2SMS_ENDPOINT = 'https://www.fast2sms.com/dev/bulkV2';

const isLogOnly = () => (process.env.SMS_LOG_ONLY ?? 'true').toLowerCase() !== 'false';

class Fast2SmsSender implements SmsSender {
    async send(msg: SmsMessage): Promise<void> {
        if (isLogOnly()) {
            logger.info(`[sms-log-only] to=${msg.phone} code=${msg.code ?? '(no code)'} body="${msg.body}"`);
            return;
        }

        const apiKey = process.env.FAST2SMS_API_KEY;
        if (!apiKey) {
            throw new ProviderError('FAST2SMS_API_KEY is not configured.');
        }

        const route = (process.env.FAST2SMS_ROUTE ?? 'otp').toLowerCase();
        const body: Record<string, string> = { route, numbers: msg.phone };

        if (route === 'otp') {
            if (!msg.code) {
                throw new ProviderError('Fast2SMS otp route requires a code.');
            }
            body.variables_values = msg.code;
        } else if (route === 'dlt') {
            const senderId = process.env.FAST2SMS_SENDER_ID;
            const templateId = process.env.FAST2SMS_TEMPLATE_ID;
            if (!senderId || !templateId) {
                throw new ProviderError('FAST2SMS_SENDER_ID and FAST2SMS_TEMPLATE_ID required for dlt route.');
            }
            body.sender_id = senderId;
            body.message = templateId;
            body.variables_values = msg.code ?? '';
        } else {
            body.message = msg.body;
        }

        try {
            const response = await axios.post(FAST2SMS_ENDPOINT, body, {
                headers: {
                    authorization: apiKey,
                    'Content-Type': 'application/json',
                },
                timeout: 10_000,
            });
            const data = response.data;
            if (!data?.return) {
                const message = Array.isArray(data?.message) ? data.message.join('; ') : (data?.message ?? 'Unknown Fast2SMS error');
                throw new ProviderError(`Fast2SMS delivery failed: ${message}`);
            }
        } catch (err) {
            if (err instanceof ProviderError) throw err;
            const axiosErr = err as { response?: { data?: any }; message?: string };
            const detail = axiosErr.response?.data?.message ?? axiosErr.message ?? 'Fast2SMS request failed';
            logger.error('Fast2SMS request failed', axiosErr.response?.data ?? axiosErr.message ?? err);
            throw new ProviderError(`Fast2SMS delivery failed: ${JSON.stringify(detail)}`);
        }
    }
}

export const smsSender: SmsSender = new Fast2SmsSender();
