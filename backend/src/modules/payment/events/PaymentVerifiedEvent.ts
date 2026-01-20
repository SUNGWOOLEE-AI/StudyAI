export class PaymentVerifiedEvent {
    constructor(
        public readonly userId: string,
        public readonly productId: string,
        public readonly amount: number,
        public readonly merchantUid: string,
        public readonly paidAt: Date
    ) { }
}
