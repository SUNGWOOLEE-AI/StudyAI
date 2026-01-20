import * as PortOne from "@portone/browser-sdk/v2";
import { PAYMENT_CONFIG } from "../config/payment";

/**
 * Payment Service Module
 * Handles interaction with PortOne SDK and Payment Logic.
 */
export class PaymentService {
    /**
     * Request a payment using PortOne V2 SDK.
     * @param isMock If true, simulates a successful payment without opening SDK.
     */
    static async requestPayment(isMock: boolean = false): Promise<any> {

        // 1. Mock Mode (For development without Business License)
        if (isMock) {
            console.log("[PaymentService] Mock Payment Initiated...");
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        paymentId: `mock_pay_${Date.now()}`,
                        transactionType: "PAYMENT",
                        txId: `mock_tx_${Date.now()}`,
                        totalAmount: PAYMENT_CONFIG.product.price,
                        method: "CARD",
                    });
                }, 1000); // Simulate network delay
            });
        }

        // 2. Real Mode (PortOne SDK)
        const paymentId = `pay_${Date.now()}`;
        const response = await PortOne.requestPayment({
            storeId: PAYMENT_CONFIG.portone.storeId,
            channelKey: PAYMENT_CONFIG.portone.channelKey,
            paymentId: paymentId,
            orderName: PAYMENT_CONFIG.product.name,
            totalAmount: PAYMENT_CONFIG.product.price,
            currency: PAYMENT_CONFIG.product.currency as any,
            payMethod: "CARD",
            customer: {
                fullName: "Test User", // In real app, get from user profile
                phoneNumber: "010-0000-0000",
                email: "test@studyai.com",
            }
        });

        if (response?.code != null) {
            throw new Error(`Payment Failed [${response.code}]: ${response.message}`);
        }

        return response;
    }
}
