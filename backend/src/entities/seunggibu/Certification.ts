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

@Entity("seunggibu_certifications")
export class Certification {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => StudentRecord, { onDelete: "CASCADE" })
    @JoinColumn({ name: "student_record_id" })
    studentRecord!: StudentRecord;

    @Column({ name: "student_record_id" })
    @Index()
    studentRecordId!: string;

    @Column({ name: "certification_name", nullable: true })
    certificationName?: string;

    @Column({ name: "grade_or_level", nullable: true })
    gradeOrLevel?: string;

    @Column({ name: "acquisition_date", nullable: true })
    acquisitionDate?: string;

    @Column({ name: "issuing_organization", nullable: true })
    issuingOrganization?: string;

    @Column({ name: "registration_number", nullable: true })
    registrationNumber?: string;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;
}
