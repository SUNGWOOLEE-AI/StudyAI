import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";

@Entity("student_records")
export class StudentRecord {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: "user_id" })
    user!: User;

    @Column({ name: "user_id" })
    userId!: string;

    @Column({ name: "file_name" })
    fileName!: string;

    @Column({ name: "file_path" })
    filePath!: string;

    @Column({ name: "file_type" })
    fileType!: string;

    @Column("jsonb", { name: "parsed_data", nullable: true })
    parsedData?: object;

    @Column({ name: "parsing_status", default: "pending" })
    parsingStatus!: string; // pending, processing, completed, failed

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
