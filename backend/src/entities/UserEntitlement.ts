import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";
// import { Product } from "../modules/payment"; // Loose coupling preference: maybe just store productId

@Entity("user_entitlements")
export class UserEntitlement {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ name: "user_id" })
    @Index()
    userId!: string;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: "user_id" })
    user!: User;

    @Column({ name: "product_id" })
    productId!: string;

    @Column({ name: "student_analysis_total", default: 0 })
    studentAnalysisTotal!: number;

    @Column({ name: "student_analysis_remaining", default: 0 })
    studentAnalysisRemaining!: number;

    @Column({ name: "valid_from", default: () => "CURRENT_TIMESTAMP" })
    validFrom!: Date;

    @Column({ name: "valid_until", nullable: true })
    validUntil?: Date;

    @Column({ default: "active" })
    @Index()
    status!: string; // active, expired

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
