import { AppDataSource } from "../../../config/data-source";
import { PaymentTransaction, PaymentStatus } from "../entities/PaymentTransaction";
import { Product } from "../entities/Product";
import { PaymentVerifiedEvent } from "../events/PaymentVerifiedEvent";
import { CompletePaymentDto } from "../dto/CompletePaymentDto";
import { EventEmitter } from "events";
import { getErrorMessage } from "../../../types/common";

// PortOne API Response Types
interface PortOnePaymentResponse {
    code: number;
    message: string;
    response: {
        imp_uid: string;
        merchant_uid: string;
        status: string;
        amount: number;
        paid_at: number;
        receipt_url?: string;
    };
}

interface PortOneTokenResponse {
    code: number;
    message: string;
    response: {
        access_token: string;
        expired_at: number;
    };
}

export class PaymentService extends EventEmitter {
    private readonly PORTONE_API_URL = 'https://api.iamport.kr';
    private isProduction = process.env.NODE_ENV === 'production';
    private cachedToken: { token: string; expiresAt: number } | null = null;

    private get transactionRepo() {
        return AppDataSource.getRepository(PaymentTransaction);
    }

    private get productRepo() {
        return AppDataSource.getRepository(Product);
    }

    async completePayment(userId: string, dto: CompletePaymentDto): Promise<PaymentTransaction> {
        console.log(`[PaymentModule] Processing payment completion for ${dto.merchant_uid}`);

        // 1. Verify payment with PortOne
        const paymentData = await this.verifyPortOne(dto.imp_uid, dto.merchant_uid, dto.expected_amount);

        // 2. Save Transaction
        let transaction = await this.transactionRepo.findOne({ where: { merchantUid: dto.merchant_uid } });
        if (!transaction) {
            transaction = new PaymentTransaction();
            transaction.merchantUid = dto.merchant_uid;
            transaction.userId = userId;
            transaction.amount = paymentData.amount;
            transaction.provider = "portone";
        }

        transaction.impUid = dto.imp_uid;
        transaction.status = paymentData.status === "paid" ? PaymentStatus.PAID : PaymentStatus.FAILED;
        transaction.paidAt = paymentData.paid_at ? new Date(paymentData.paid_at * 1000) : new Date();
        transaction.receiptUrl = paymentData.receipt_url;

        if (paymentData.error_message) {
            transaction.errorMessage = paymentData.error_message;
        }

        await this.transactionRepo.save(transaction);

        // 3. Emit Event if successful
        if (transaction.status === PaymentStatus.PAID) {
            console.log(`[PaymentModule] Emit 'payment.verified' for user ${userId}`);
            this.emit("payment.verified", new PaymentVerifiedEvent(
                userId,
                transaction.productId || "unknown",
                transaction.amount,
                transaction.merchantUid,
                transaction.paidAt
            ));
        }

        return transaction;
    }

    private async getPortOneToken(): Promise<string> {
        const apiKey = process.env.PORTONE_API_KEY;
        const apiSecret = process.env.PORTONE_API_SECRET;

        if (!apiKey || !apiSecret) {
            throw new Error('PortOne API credentials not configured');
        }

        // Use cached token if valid
        if (this.cachedToken && Date.now() < this.cachedToken.expiresAt - 60000) {
            return this.cachedToken.token;
        }

        const response = await fetch(`${this.PORTONE_API_URL}/users/getToken`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imp_key: apiKey, imp_secret: apiSecret }),
        });

        const data: PortOneTokenResponse = await response.json();

        if (data.code !== 0) {
            throw new Error(`PortOne auth failed: ${data.message}`);
        }

        this.cachedToken = {
            token: data.response.access_token,
            expiresAt: data.response.expired_at * 1000,
        };

        return this.cachedToken.token;
    }

    private async verifyPortOne(
        impUid: string | undefined,
        merchantUid: string,
        expectedAmount?: number
    ): Promise<{ status: string; amount: number; paid_at?: number; receipt_url?: string; error_message?: string }> {

        // Development mode: use mock if no PortOne credentials
        const hasCredentials = process.env.PORTONE_API_KEY && process.env.PORTONE_API_SECRET;

        if (!hasCredentials) {
            console.warn('[PaymentModule] ⚠️ PortOne credentials not set - using MOCK mode (NOT for production!)');

            if (this.isProduction) {
                throw new Error('Payment verification unavailable: PortOne credentials required in production');
            }

            // Mock mode: still verify expected amount if provided
            if (expectedAmount) {
                return { status: "paid", amount: expectedAmount };
            }
            return { status: "paid", amount: 9900 };
        }

        if (!impUid) {
            return { status: "failed", amount: 0, error_message: "Missing imp_uid" };
        }

        try {
            // Get access token
            const token = await this.getPortOneToken();

            // Verify payment with PortOne API
            const response = await fetch(`${this.PORTONE_API_URL}/payments/${impUid}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            const data: PortOnePaymentResponse = await response.json();

            if (data.code !== 0) {
                console.error(`[PaymentModule] PortOne verification failed: ${data.message}`);
                return { status: "failed", amount: 0, error_message: data.message };
            }

            const payment = data.response;

            // CRITICAL: Verify merchant_uid matches
            if (payment.merchant_uid !== merchantUid) {
                console.error(`[PaymentModule] merchant_uid mismatch: expected ${merchantUid}, got ${payment.merchant_uid}`);
                return { status: "failed", amount: 0, error_message: "merchant_uid mismatch - possible fraud attempt" };
            }

            // CRITICAL: Verify amount matches expected amount
            if (expectedAmount && payment.amount !== expectedAmount) {
                console.error(`[PaymentModule] Amount mismatch: expected ${expectedAmount}, got ${payment.amount}`);
                return { status: "failed", amount: payment.amount, error_message: `Amount mismatch: expected ${expectedAmount}, received ${payment.amount}` };
            }

            // If no expected amount provided, look up from Product DB
            if (!expectedAmount) {
                const productAmount = await this.getExpectedAmountFromMerchantUid(merchantUid);
                if (productAmount && payment.amount !== productAmount) {
                    console.error(`[PaymentModule] Amount mismatch with product: expected ${productAmount}, got ${payment.amount}`);
                    return { status: "failed", amount: payment.amount, error_message: `Amount mismatch with product price` };
                }
            }

            console.log(`[PaymentModule] ✅ Payment verified: ${impUid}, amount: ${payment.amount}, status: ${payment.status}`);

            return {
                status: payment.status,
                amount: payment.amount,
                paid_at: payment.paid_at,
                receipt_url: payment.receipt_url,
            };
        } catch (error: unknown) {
            console.error('[PaymentModule] PortOne API error:', error);
            return { status: "failed", amount: 0, error_message: getErrorMessage(error) };
        }
    }

    // Extract product code from merchant_uid and get expected price
    private async getExpectedAmountFromMerchantUid(merchantUid: string): Promise<number | null> {
        // Format: PRODUCT_CODE_TIMESTAMP (e.g., "PREMIUM_ANALYSIS_1706400000000")
        const parts = merchantUid.split('_');
        if (parts.length < 2) return null;

        const productCode = parts.slice(0, -1).join('_'); // Everything except last part (timestamp)

        try {
            const product = await this.productRepo.findOne({ where: { code: productCode, isActive: true } });
            return product?.price || null;
        } catch {
            return null;
        }
    }
}

export const paymentService = new PaymentService();
