import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from "typeorm";

export enum PaymentStatus {
    PENDING = 'pending',
    PAID = 'paid',
    FAILED = 'failed',
    CANCELLED = 'cancelled',
}

@Entity("payment_transactions")
export class PaymentTransaction {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    // Generic User ID (Module doesn't know about User entity relation directly to keep loose coupling, 
    // or we can allow loose linkage via ID). We'll store ID.
    @Column({ name: "user_id", type: "uuid" })
    @Index()
    userId!: string;

    @Column({ name: "product_id", type: "uuid", nullable: true })
    productId?: string;

    @Column({ name: "payment_provider", length: 50 })
    provider!: string; // e.g., 'portone'

    @Column({ name: "amount", type: "int" })
    amount!: number;

    @Column({ name: "currency", length: 10, default: "KRW" })
    currency!: string;

    @Column({
        type: "enum",
        enum: PaymentStatus,
        default: PaymentStatus.PENDING
    })
    @Index()
    status!: PaymentStatus;

    @Column({ name: "merchant_uid", length: 255, unique: true })
    @Index()
    merchantUid!: string;

    @Column({ name: "imp_uid", length: 255, nullable: true })
    @Index()
    impUid?: string; // PortOne transaction ID

    @Column({ name: "receipt_url", type: "text", nullable: true })
    receiptUrl?: string;

    @Column({ name: "error_message", type: "text", nullable: true })
    errorMessage?: string;

    @Column({ name: "paid_at", type: "timestamp", nullable: true })
    paidAt?: Date;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
