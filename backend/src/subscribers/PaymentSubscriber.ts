import { paymentService, PaymentVerifiedEvent } from "../modules/payment";
import { AppDataSource } from "../config/data-source";
import { UserEntitlement } from "../entities/UserEntitlement";

export class PaymentSubscriber {
    constructor() {
        console.log("[PaymentSubscriber] Initialized. Listening for payment events...");
        paymentService.on("payment.verified", this.handlePaymentVerified.bind(this));
    }

    async handlePaymentVerified(event: PaymentVerifiedEvent) {
        console.log(`[PaymentSubscriber] Event Received: Payment Verified for User ${event.userId}, Amount ${event.amount}`);

        const entitlementRepo = AppDataSource.getRepository(UserEntitlement);

        // Logic: Grant entitlement based on product or amount
        // Simplification for Mock: If amount >= 9900, grant 5 analysis tickets

        let entitlement = new UserEntitlement();
        entitlement.userId = event.userId;
        entitlement.productId = event.productId || "unknown"; // In real app, look up product by ID
        entitlement.studentAnalysisTotal = 5;
        entitlement.studentAnalysisRemaining = 5;
        entitlement.status = 'active';

        // Valid for 30 days
        const validUntil = new Date();
        validUntil.setDate(validUntil.getDate() + 30);
        entitlement.validUntil = validUntil;

        await entitlementRepo.save(entitlement);
        console.log(`[PaymentSubscriber] Granted Entitlement to User ${event.userId}`);
    }
}
