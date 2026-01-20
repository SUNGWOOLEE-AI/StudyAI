import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

@Entity("prompt_templates")
export class PromptTemplate {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ name: "template_name", unique: true })
    templateName!: string;

    @Column({ name: "template_type" })
    templateType!: string;

    @Column("text", { name: "system_prompt" })
    systemPrompt!: string;

    @Column("text", { name: "user_prompt_template" })
    userPromptTemplate!: string;

    @Column("jsonb", { name: "output_schema" })
    outputSchema!: object;

    @Column({ default: "v1.0" })
    version!: string;

    @Column({ name: "is_active", default: true })
    isActive!: boolean;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
