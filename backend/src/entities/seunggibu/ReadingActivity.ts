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

@Entity("seunggibu_reading_activities")
export class ReadingActivity {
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

    @Column({ name: "book_title", nullable: true })
    bookTitle?: string;

    @Column({ nullable: true })
    author?: string;

    @Column({ name: "related_subject", nullable: true })
    relatedSubject?: string;

    @Column({ type: "text", name: "reading_comment", nullable: true })
    readingComment?: string;

    @Column({ name: "reading_date", nullable: true })
    readingDate?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
