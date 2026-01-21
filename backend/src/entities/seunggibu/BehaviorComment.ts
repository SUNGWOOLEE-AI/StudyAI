import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from "typeorm";
import { StudentRecord } from "../StudentRecord";

@Entity("seunggibu_behavior_comments")
export class BehaviorComment {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => StudentRecord, { onDelete: "CASCADE" })
    @JoinColumn({ name: "student_record_id" })
    studentRecord!: StudentRecord;

    @Column({ name: "student_record_id" })
    @Index()
    studentRecordId!: string;

    @Column({ name: "academic_year", nullable: true })
    academicYear?: string;

    @Column({ nullable: true })
    grade?: string;

    @Column({ type: "text", name: "comment_text", nullable: true })
    commentText?: string;

    @Column("simple-array", { name: "extracted_traits", nullable: true })
    extractedTraits?: string[];

    @Column("jsonb", { name: "ai_analysis", nullable: true })
    aiAnalysis?: {
        personality?: string[];
        strengths?: string[];
        areas_for_growth?: string[];
        leadership?: string;
        social_skills?: string;
    };

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
