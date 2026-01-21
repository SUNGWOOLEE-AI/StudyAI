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

export enum AuditAction {
    CREATE = "CREATE",
    UPDATE = "UPDATE",
    DELETE = "DELETE",
    SOFT_DELETE = "SOFT_DELETE",
    RESTORE = "RESTORE",
}

@Entity("audit_logs")
@Index(["entityType", "entityId"])
@Index(["createdAt"])
export class AuditLog {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ name: "entity_type" })
    @Index()
    entityType!: string;

    @Column({ name: "entity_id" })
    entityId!: string;

    @Column({
        type: "enum",
        enum: AuditAction,
    })
    action!: AuditAction;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: "user_id" })
    user?: User;

    @Column({ name: "user_id", nullable: true })
    userId?: string;

    @Column({ name: "guest_session_id", nullable: true })
    guestSessionId?: string;

    @Column("jsonb", { name: "old_values", nullable: true })
    oldValues?: Record<string, any>;

    @Column("jsonb", { name: "new_values", nullable: true })
    newValues?: Record<string, any>;

    @Column("simple-array", { name: "changed_fields", nullable: true })
    changedFields?: string[];

    @Column({ name: "ip_address", nullable: true })
    ipAddress?: string;

    @Column({ name: "user_agent", type: "text", nullable: true })
    userAgent?: string;

    @Column({ name: "request_id", nullable: true })
    requestId?: string;

    @Column({ type: "text", nullable: true })
    reason?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
