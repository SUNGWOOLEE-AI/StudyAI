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
import { AcademicDevelopment } from "./AcademicDevelopment";
import { SubjectDetail } from "./SubjectDetail";

@Entity("seunggibu_subject_grades")
export class SubjectGrade {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => AcademicDevelopment, dev => dev.subjectGrades, { onDelete: "CASCADE" })
    @JoinColumn({ name: "academic_development_id" })
    academicDevelopment!: AcademicDevelopment;

    @Column({ name: "academic_development_id" })
    @Index()
    academicDevelopmentId!: string;

    @Column({ name: "subject_name", nullable: true })
    subjectName?: string;

    @Column({ name: "subject_category", nullable: true })
    subjectCategory?: string;

    @Column({ type: "decimal", precision: 5, scale: 2, name: "raw_score", nullable: true })
    rawScore?: number;

    @Column({ name: "achievement_level", nullable: true })
    achievementLevel?: string;

    @Column({ name: "rank_grade", nullable: true })
    rankGrade?: string;

    @Column({ name: "standard_score", nullable: true })
    standardScore?: number;

    @Column({ nullable: true })
    percentile?: number;

    @Column({ name: "class_average", type: "decimal", precision: 5, scale: 2, nullable: true })
    classAverage?: number;

    @Column({ name: "grade_average", type: "decimal", precision: 5, scale: 2, nullable: true })
    gradeAverage?: number;

    @Column({ name: "standard_deviation", type: "decimal", precision: 5, scale: 2, nullable: true })
    standardDeviation?: number;

    @Column({ name: "total_students", nullable: true })
    totalStudents?: number;

    @Column({ name: "credit_units", nullable: true })
    creditUnits?: number;

    @Column({ name: "course_type", nullable: true })
    courseType?: string;

    @OneToMany(() => SubjectDetail, detail => detail.subjectGrade)
    details?: SubjectDetail[];

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
