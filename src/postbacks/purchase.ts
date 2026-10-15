import type { Request, Response } from 'express';

/** Gateway navigation requests a refresh; it never confirms collection. */
export const PurchaseSuccess = async (req: Request, res: Response) => {
    const attempt = typeof req.query.attempt === 'string' && /^[a-f0-9-]{36}$/i.test(req.query.attempt)
        ? req.query.attempt : '';
    const url = attempt ? `fnehitemvp://confirm-payment?attempt=${encodeURIComponent(attempt)}` : 'fnehitemvp://pending-orders-list';
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Return to Finhite</title></head><body style="font-family:system-ui;text-align:center;padding:48px 24px">
        <h2>Check your payment in Finhite</h2><p>Return to the app to check the latest status.</p>
        <a href="${url}" style="display:inline-block;padding:16px;background:#166534;color:white;border-radius:8px">Return to app</a>
        </body></html>`);
};
