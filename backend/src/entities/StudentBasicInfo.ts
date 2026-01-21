import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
    ManyToOne,
    JoinColumn,
} from "typeorm";
import { User } from "./User";

@Entity("student_basic_info")
export class StudentBasicInfo {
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

    @Column({ name: "student_name" })
    studentName!: string;

    @Column({ name: "school_name" })
    schoolName!: string;

    @Column({ nullable: true })
    grade?: string;

    @Column({ name: "contact_phone" })
    contactPhone!: string;

    @Column({ name: "contact_email" })
    @Index()
    contactEmail!: string;

    @Column({ name: "ip_address", nullable: true })
    ipAddress?: string;

    @Column({ name: "user_agent", type: "text", nullable: true })
    userAgent?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
