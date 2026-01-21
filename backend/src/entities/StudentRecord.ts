import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
    OneToMany,
} from "typeorm";
import { User } from "./User";
import { RecordRevision } from "./RecordRevision";

@Entity("student_records")
export class StudentRecord {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: "user_id" })
    user?: User;

    @Column({ name: "user_id", nullable: true })
    userId?: string;

    @Column({ name: "guest_session_id", nullable: true })
    @Index()
    guestSessionId?: string;

    @Column({ name: "file_name" })
    fileName!: string;

    @Column({ name: "file_path" })
    filePath!: string;

    @Column({ name: "file_type" })
    fileType!: string;

    @Column({ name: "file_hash", nullable: true })
    fileHash?: string;

    @Column({ name: "file_size", nullable: true })
    fileSize?: number;

    @Column("jsonb", { name: "parsed_data", nullable: true })
    parsedData?: object;

    @Column({ name: "parsing_status", default: "pending" })
    parsingStatus!: string;

    @Column({ name: "is_structured", default: false })
    isStructured!: boolean;

    @Column({ name: "current_revision_number", default: 1 })
    currentRevisionNumber!: number;

    @OneToMany(() => RecordRevision, revision => revision.studentRecord)
    revisions?: RecordRevision[];

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;

    @DeleteDateColumn({ name: "deleted_at" })
    deletedAt?: Date;
}
