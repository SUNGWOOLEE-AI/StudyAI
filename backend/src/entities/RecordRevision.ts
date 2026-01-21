import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    Index,
    ManyToOne,
    JoinColumn,
} from "typeorm";
import { StudentRecord } from "./StudentRecord";
import { User } from "./User";

@Entity("record_revisions")
@Index(["studentRecordId", "revisionNumber"])
export class RecordRevision {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => StudentRecord, { onDelete: "CASCADE" })
    @JoinColumn({ name: "student_record_id" })
    studentRecord!: StudentRecord;

    @Column({ name: "student_record_id" })
    studentRecordId!: string;

    @Column({ name: "revision_number" })
    revisionNumber!: number;

    @Column("jsonb", { name: "parsed_data_snapshot", nullable: true })
    parsedDataSnapshot?: object;

    @Column({ name: "file_hash", nullable: true })
    fileHash?: string;

    @Column({ name: "data_hash", nullable: true })
    dataHash?: string;

    @Column({ name: "file_size", nullable: true })
    fileSize?: number;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: "created_by" })
    createdBy?: User;

    @Column({ name: "created_by_id", nullable: true })
    createdById?: string;

    @Column({ type: "text", nullable: true })
    reason?: string;

    @Column("jsonb", { name: "changes_summary", nullable: true })
    changesSummary?: {
        addedFields?: string[];
        removedFields?: string[];
        modifiedFields?: string[];
    };

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
