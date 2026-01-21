import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from "typeorm";
import { SubjectGrade } from "./SubjectGrade";

@Entity("seunggibu_subject_details")
export class SubjectDetail {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => SubjectGrade, grade => grade.details, { onDelete: "CASCADE" })
    @JoinColumn({ name: "subject_grade_id" })
    subjectGrade!: SubjectGrade;

    @Column({ name: "subject_grade_id" })
    @Index()
    subjectGradeId!: string;

    @Column({ type: "text", name: "detail_text", nullable: true })
    detailText?: string;

    @Column({ name: "word_count", nullable: true })
    wordCount?: number;

    @Column("simple-array", { name: "extracted_keywords", nullable: true })
    extractedKeywords?: string[];

    @Column("jsonb", { name: "ai_analysis", nullable: true })
    aiAnalysis?: {
        strengths?: string[];
        improvements?: string[];
        keywords?: string[];
        score?: number;
    };

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
