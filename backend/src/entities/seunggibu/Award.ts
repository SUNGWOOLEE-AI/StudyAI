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

@Entity("seunggibu_awards")
export class Award {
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

    @Column({ name: "award_name", nullable: true })
    awardName?: string;

    @Column({ name: "award_rank", nullable: true })
    awardRank?: string;

    @Column({ name: "award_date", nullable: true })
    awardDate?: string;

    @Column({ name: "awarding_organization", nullable: true })
    awardingOrganization?: string;

    @Column({ name: "participant_count", nullable: true })
    participantCount?: string;

    @Column({ type: "text", nullable: true })
    description?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
