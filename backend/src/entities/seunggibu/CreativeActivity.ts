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
import { ActivityDetail } from "./ActivityDetail";

export enum ActivityType {
    AUTONOMOUS = "autonomous",
    CLUB = "club",
    VOLUNTEER = "volunteer",
    CAREER = "career",
}

@Entity("seunggibu_creative_activities")
export class CreativeActivity {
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

    @Column({
        type: "enum",
        enum: ActivityType,
        name: "activity_type",
        nullable: true,
    })
    activityType?: ActivityType;

    @Column({ name: "total_hours", nullable: true })
    totalHours?: number;

    @Column({ type: "text", name: "summary_comment", nullable: true })
    summaryComment?: string;

    @OneToMany(() => ActivityDetail, detail => detail.creativeActivity)
    details?: ActivityDetail[];

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
