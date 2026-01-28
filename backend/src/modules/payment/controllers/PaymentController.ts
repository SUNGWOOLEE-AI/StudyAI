import { Request, Response } from "express";
import { paymentService } from "../services/PaymentService";
import { AuthenticatedRequest } from "../../../middleware/auth";
import { getErrorMessage } from "../../../types/common";

export class PaymentController {

    static async complete(req: Request, res: Response) {
        try {
            const userId = (req as AuthenticatedRequest).user?.sub; // Auth Middleware populates req.user
            if (!userId) {
                res.status(401).json({ success: false, message: "Unauthorized" });
                return;
            }

            const result = await paymentService.completePayment(userId, req.body);

            res.status(200).json({ success: true, transaction: result });
        } catch (error: unknown) {
            console.error("Payment Complete Error:", error);
            res.status(500).json({ success: false, message: getErrorMessage(error) });
        }
    }
}
