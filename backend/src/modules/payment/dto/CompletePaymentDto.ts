export class CompletePaymentDto {
    merchant_uid!: string;
    imp_uid?: string;
    status?: string;
    expected_amount?: number; // Client-side amount for server verification
}
