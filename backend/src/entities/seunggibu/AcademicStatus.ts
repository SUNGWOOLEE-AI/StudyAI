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

@Entity("seunggibu_academic_status")
export class AcademicStatus {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => StudentRecord, { onDelete: "CASCADE" })
    @JoinColumn({ name: "student_record_id" })
    studentRecord!: StudentRecord;

    @Column({ name: "student_record_id" })
    @Index()
    studentRecordId!: string;

    @Column({ name: "school_name", nullable: true })
    schoolName?: string;

    @Column({ nullable: true })
    grade?: string;

    @Column({ name: "class_number", nullable: true })
    classNumber?: string;

    @Column({ name: "student_number", nullable: true })
    studentNumber?: string;

    @Column({ name: "admission_date", nullable: true })
    admissionDate?: string;

    @Column({ name: "graduation_date", nullable: true })
    graduationDate?: string;

    @Column({ name: "school_type", nullable: true })
    schoolType?: string;

    @Column({ name: "curriculum_type", nullable: true })
    curriculumType?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
