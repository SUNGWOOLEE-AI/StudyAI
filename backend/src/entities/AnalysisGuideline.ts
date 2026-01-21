import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from "typeorm";

@Entity("analysis_guidelines")
export class AnalysisGuideline {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ name: "guideline_name" })
    @Index()
    guidelineName!: string;

    @Column({ default: "1.0" })
    @Index()
    version!: string;

    @Column({ type: "text", nullable: true })
    description?: string;

    @Column("jsonb", { name: "evaluation_criteria", nullable: true })
    evaluationCriteria?: {
        categories: {
            name: string;
            weight: number;
            subCriteria: {
                name: string;
                weight: number;
                description?: string;
            }[];
        }[];
    };

    @Column("jsonb", { name: "scoring_weights", nullable: true })
    scoringWeights?: Record<string, number>;

    @Column("jsonb", { name: "analysis_prompts", nullable: true })
    analysisPrompts?: {
        overall?: string;
        academic?: string;
        activity?: string;
        strategy?: string;
    };

    @Column({ name: "is_active", default: true })
    isActive!: boolean;

    @Column({ name: "is_default", default: false })
    isDefault!: boolean;

    @CreateDateColumn({ name: "created_at" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt!: Date;
}
