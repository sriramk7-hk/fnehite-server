import { NextFunction, Request, Response } from "express"
import HttpStatus from 'http-status';
import { AppError } from "../utils/error-handler";
import fintechPrimitives from "../constants/fintech-primitives";

export const MandateSuccess = async (req: Request, res: Response, next: NextFunction) => {
   
    console.log("MandateSuccess postback called with body:", req.body);
    try {
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Mandate Success</title>
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <style>
                    .btn { padding: 15px 25px; background: #007AFF; color: white; border: none; border-radius: 8px; font-size: 18px; cursor: pointer; }
                </style>
            </head>
            <body>
                <div style="text-align: center; margin-top: 50px;">
                    <h2>Mandate Process Complete</h2>
                    <p>Click the button below to return to Finhite.</p>
                    
                    <a href="fnehitemvp://mandate-success" class="btn">Return to App</a>
                </div>

                <!-- <script>
                    // Optional: Attempt auto-redirect, but the button above is the safety net
                    setTimeout(() => {
                        window.location.href = "fnehitemvp://mandate-success";
                    }, 2000);
                </script> -->
            </body>
            </html>
        `);

    } catch (err) {
        console.log(err)
        next(new AppError("Failed to handle mandate webhook", HttpStatus.BAD_REQUEST));
    }
}