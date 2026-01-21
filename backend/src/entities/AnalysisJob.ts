import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from "typeorm";
import { User } from "./User";
import { StudentRecord } from "./StudentRecord";
import { PrivacyConsent } from "./PrivacyConsent";
import { AnalysisGuideline } from "./AnalysisGuideline";

@Entity("analysis_jobs")
export class AnalysisJob {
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

    @ManyToOne(() => StudentRecord)
    @JoinColumn({ name: "student_record_id" })
    studentRecord!: StudentRecord;

    @Column({ name: "student_record_id" })
    studentRecordId!: string;

    @Column({ name: "job_type" })
    jobType!: string;

    @Column({ default: "pending" })
    status!: string;

    @Column({ nullable: true })
    provider?: string;

    @ManyToOne(() => AnalysisGuideline, { nullable: true })
    @JoinColumn({ name: "guideline_id" })
    guideline?: AnalysisGuideline;

    @Column({ name: "guideline_id", nullable: true })
    guidelineId?: string;

    @Column({ name: "guideline_version", nullable: true })
    guidelineVersion?: string;

    @ManyToOne(() => PrivacyConsent, { nullable: true })
    @JoinColumn({ name: "privacy_consent_id" })
    privacyConsent?: PrivacyConsent;

    @Column({ name: "privacy_consent_id", nullable: true })
    privacyConsentId?: string;

    @Column("jsonb", { nullable: true })
    result?: object;

    @Column("text", { name: "error_message", nullable: true })
    errorMessage?: string;

    @Column({ name: "tokens_used", nullable: true })
    tokensUsed?: number;

    @Column({ name: "processing_time_ms", nullable: true })
    processingTimeMs?: number;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
