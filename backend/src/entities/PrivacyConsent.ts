import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    Index,
    ManyToOne,
    JoinColumn,
} from "typeorm";
import { User } from "./User";

export enum ConsentType {
    PERSONAL_DATA_COLLECTION = "personal_data_collection",
    PERSONAL_DATA_PROCESSING = "personal_data_processing",
    TERMS_OF_SERVICE = "terms_of_service",
    PRIVACY_POLICY = "privacy_policy",
    MARKETING = "marketing",
}

@Entity("privacy_consents")
export class PrivacyConsent {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: "user_id" })
    user?: User;

    @Column({ name: "user_id", nullable: true })
    userId?: string;

    @Column({ name: "guest_session_id", nullable: true })
    @Index()
    guestSessionId?: string;

    @Column({
        type: "enum",
        enum: ConsentType,
        name: "consent_type",
    })
    @Index()
    consentType!: ConsentType;

    @Column({ name: "consent_version", default: "1.0" })
    consentVersion!: string;

    @Column({ name: "is_consented", default: false })
    isConsented!: boolean;

    @Column({ name: "consent_text", type: "text", nullable: true })
    consentText?: string;

    @Column({ name: "ip_address", nullable: true })
    ipAddress?: string;

    @Column({ name: "user_agent", type: "text", nullable: true })
    userAgent?: string;

    @CreateDateColumn({ name: "consented_at" })
    consentedAt!: Date;

    @Column({ name: "revoked_at", type: "timestamp", nullable: true })
    revokedAt?: Date;
}
