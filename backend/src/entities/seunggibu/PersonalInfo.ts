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

@Entity("seunggibu_personal_info")
export class PersonalInfo {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => StudentRecord, { onDelete: "CASCADE" })
    @JoinColumn({ name: "student_record_id" })
    studentRecord!: StudentRecord;

    @Column({ name: "student_record_id" })
    @Index()
    studentRecordId!: string;

    @Column({ nullable: true })
    name?: string;

    @Column({ nullable: true })
    gender?: string;

    @Column({ name: "birth_date", nullable: true })
    birthDate?: string;

    @Column({ type: "text", nullable: true })
    address?: string;

    @Column({ name: "resident_registration_number", nullable: true })
    residentRegistrationNumber?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
