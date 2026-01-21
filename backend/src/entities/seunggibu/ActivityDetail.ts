import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from "typeorm";
import { CreativeActivity } from "./CreativeActivity";

@Entity("seunggibu_activity_details")
export class ActivityDetail {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => CreativeActivity, activity => activity.details, { onDelete: "CASCADE" })
    @JoinColumn({ name: "creative_activity_id" })
    creativeActivity!: CreativeActivity;

    @Column({ name: "creative_activity_id" })
    @Index()
    creativeActivityId!: string;

    @Column({ name: "activity_name", nullable: true })
    activityName?: string;

    @Column({ nullable: true })
    role?: string;

    @Column({ name: "duration_hours", nullable: true })
    durationHours?: number;

    @Column({ name: "activity_date", nullable: true })
    activityDate?: string;

    @Column({ name: "activity_period", nullable: true })
    activityPeriod?: string;

    @Column({ type: "text", nullable: true })
    description?: string;

    @Column({ type: "text", name: "teacher_comment", nullable: true })
    teacherComment?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
