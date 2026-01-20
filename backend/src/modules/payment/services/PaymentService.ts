import { AppDataSource } from "../../../config/data-source";
import { PaymentTransaction, PaymentStatus } from "../entities/PaymentTransaction";
import { PaymentVerifiedEvent } from "../events/PaymentVerifiedEvent";
import { CompletePaymentDto } from "../dto/CompletePaymentDto";
// import axios from 'axios'; // For PortOne API call
import { EventEmitter } from "events";

export class PaymentService extends EventEmitter {
    private get transactionRepo() {
        return AppDataSource.getRepository(PaymentTransaction);
    }

    // Singleton pattern for Event Emitter sharing if needed, 
    // but here we might just export a singleton instance or use dependency injection.

    async completePayment(userId: string, dto: CompletePaymentDto): Promise<PaymentTransaction> {
        console.log(`[PaymentModule] Processing payment completion for ${dto.merchant_uid}`);

        // 1. Verify payment with PortOne (Mock for test mode if no key)
        const paymentData = await this.verifyPortOne(dto.imp_uid, dto.merchant_uid);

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
        transaction.paidAt = new Date(); // In real app, use paid_at from PortOne

        await this.transactionRepo.save(transaction);

        // 3. Emit Event if successful
        if (transaction.status === PaymentStatus.PAID) {
            console.log(`[PaymentModule] Emit 'payment.verified' for user ${userId}`);
            this.emit("payment.verified", new PaymentVerifiedEvent(
                userId,
                transaction.productId || "unknown", // Logic to retrieve product ID needed
                transaction.amount,
                transaction.merchantUid,
                transaction.paidAt
            ));
        }

        return transaction;
    }

    private async verifyPortOne(impUid: string | undefined, merchantUid: string): Promise<{ status: string, amount: number }> {
        // Mock Implementation for Test Mode
        // In production, you MUST call PortOne REST API to verify amount.
        console.log(`[PaymentModule] Verifying ${impUid} / ${merchantUid} (Mock Mode)`);

        return {
            status: "paid",
            amount: 9900 // Mock amount, ideally fetch from Pre-registered db or verify with PortOne
        };
    }
}

export const paymentService = new PaymentService();
