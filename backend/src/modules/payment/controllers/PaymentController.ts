import { Request, Response } from "express";
import { paymentService } from "../services/PaymentService";

export class PaymentController {

    static async complete(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.id; // Assumes Auth Middleware populates req.user
            if (!userId) {
                res.status(401).json({ success: false, message: "Unauthorized" });
                return;
            }

            const result = await paymentService.completePayment(userId, req.body);

            res.status(200).json({ success: true, transaction: result });
        } catch (error: any) {
            console.error("Payment Complete Error:", error);
            res.status(500).json({ success: false, message: error.message });
        }
    }
}
