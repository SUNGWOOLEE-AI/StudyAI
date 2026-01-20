import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    Index,
} from "typeorm";

@Entity("users")
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ unique: true })
    @Index()
    email!: string;

    @Column({ nullable: true, select: false })
    password?: string;

    @Column()
    name!: string;

    @Column({ nullable: true })
    phone?: string;

    @Column({ name: "oauth_provider", nullable: true })
    oauthProvider?: string;

    @Column({ name: "oauth_id", nullable: true })
    oauthId?: string;

    @Column({ default: "user" })
    role!: string;

    @Column({ name: "is_active", default: true })
    isActive!: boolean;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;

    @DeleteDateColumn({ name: "deleted_at" })
    deletedAt?: Date;
}
