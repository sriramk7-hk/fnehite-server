import { Resend } from 'resend';
import { logger } from './logger';

export class ProviderError extends Error {
    public readonly cause?: unknown;
    constructor(message: string, cause?: unknown) {
        super(message);
        this.name = 'ProviderError';
        this.cause = cause;
    }
}

export type EmailMessage = {
    to: string;
    subject: string;
    html: string;
    text?: string;
};

export interface EmailSender {
    send(msg: EmailMessage): Promise<void>;
}

class ResendEmailSender implements EmailSender {
    private client: Resend | null = null;
    private from: string;

    constructor() {
        this.from = process.env.EMAIL_FROM || 'FINHITE <onboarding@resend.dev>';
    }

    private getClient(): Resend {
        if (!this.client) {
            const apiKey = process.env.RESEND_API_KEY;
            if (!apiKey) {
                throw new ProviderError('RESEND_API_KEY is not configured.');
            }
            this.client = new Resend(apiKey);
        }
        return this.client;
    }

    async send(msg: EmailMessage): Promise<void> {
        try {
            const client = this.getClient();
            const payload: any = {
                from: this.from,
                to: msg.to,
                subject: msg.subject,
                html: msg.html,
            };
            if (msg.text !== undefined) payload.text = msg.text;
            const { error } = await client.emails.send(payload);
            if (error) {
                logger.error('Resend send error', error);
                throw new ProviderError(`Resend delivery failed: ${error.message ?? 'unknown'}`, error);
            }
        } catch (err) {
            if (err instanceof ProviderError) throw err;
            logger.error('Resend send threw', err);
            throw new ProviderError('Email provider failed', err);
        }
    }
}

export const emailSender: EmailSender = new ResendEmailSender();
