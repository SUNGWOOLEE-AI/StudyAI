import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";
import { StudentRecord } from "./StudentRecord";

@Entity("analysis_jobs")
export class AnalysisJob {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: "user_id" })
    user!: User;

    @Column({ name: "user_id" })
    userId!: string;

    @ManyToOne(() => StudentRecord)
    @JoinColumn({ name: "student_record_id" })
    studentRecord!: StudentRecord;

    @Column({ name: "student_record_id" })
    studentRecordId!: string;

    @Column({ name: "job_type" })
    jobType!: string; // overall, academic, activity, strategy

    @Column({ default: "pending" })
    status!: string; // pending, processing, completed, failed

    @Column({ nullable: true })
    provider?: string; // openai, gemini, claude, perplexity

    @Column("jsonb", { nullable: true })
    result?: object;

    @Column("text", { name: "error_message", nullable: true })
    errorMessage?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
