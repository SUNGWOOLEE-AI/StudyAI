import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
    OneToMany,
} from "typeorm";
import { StudentRecord } from "../StudentRecord";
import { SubjectGrade } from "./SubjectGrade";

@Entity("seunggibu_academic_development")
export class AcademicDevelopment {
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

    @Column({ nullable: true })
    semester?: string;

    @Column({ type: "decimal", precision: 4, scale: 2, name: "overall_gpa", nullable: true })
    overallGpa?: number;

    @Column({ name: "class_rank", nullable: true })
    classRank?: string;

    @Column({ name: "grade_rank", nullable: true })
    gradeRank?: string;

    @Column({ name: "total_students_in_class", nullable: true })
    totalStudentsInClass?: number;

    @Column({ name: "total_students_in_grade", nullable: true })
    totalStudentsInGrade?: number;

    @OneToMany(() => SubjectGrade, grade => grade.academicDevelopment)
    subjectGrades?: SubjectGrade[];

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
