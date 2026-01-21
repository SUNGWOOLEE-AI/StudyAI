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

@Entity("seunggibu_attendance")
export class Attendance {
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

    @Column({ name: "total_school_days", nullable: true })
    totalSchoolDays?: number;

    @Column({ name: "absence_disease", nullable: true })
    absenceDisease?: number;

    @Column({ name: "absence_unauthorized", nullable: true })
    absenceUnauthorized?: number;

    @Column({ name: "absence_other", nullable: true })
    absenceOther?: number;

    @Column({ name: "tardy_disease", nullable: true })
    tardyDisease?: number;

    @Column({ name: "tardy_unauthorized", nullable: true })
    tardyUnauthorized?: number;

    @Column({ name: "tardy_other", nullable: true })
    tardyOther?: number;

    @Column({ name: "early_leave_disease", nullable: true })
    earlyLeaveDisease?: number;

    @Column({ name: "early_leave_unauthorized", nullable: true })
    earlyLeaveUnauthorized?: number;

    @Column({ name: "early_leave_other", nullable: true })
    earlyLeaveOther?: number;

    @Column({ name: "class_absence_disease", nullable: true })
    classAbsenceDisease?: number;

    @Column({ name: "class_absence_unauthorized", nullable: true })
    classAbsenceUnauthorized?: number;

    @Column({ name: "class_absence_other", nullable: true })
    classAbsenceOther?: number;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
