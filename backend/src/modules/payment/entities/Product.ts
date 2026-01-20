import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from "typeorm";

@Entity("products")
export class Product {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ name: "product_name", length: 100 })
    name!: string;

    @Column({ name: "product_code", length: 50, unique: true })
    @Index()
    code!: string;

    @Column({ name: "price_krw", type: "int" })
    price!: number;

    @Column({ length: 10, default: "KRW" })
    currency!: string;

    @Column({ type: "text", nullable: true })
    description?: string;

    @Column({ type: "jsonb", default: {} })
    metadata!: Record<string, any>;

    @Column({ name: "is_active", default: true })
    isActive!: boolean;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
