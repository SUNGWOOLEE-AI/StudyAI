import { AppDataSource } from "../config/data-source";
import { PromptTemplate } from "../entities/PromptTemplate";

const PROMPTS = [
    {
        templateName: "student_profile",
        templateType: "overall",
        systemPrompt: "You are an expert college admission consultant. Analyze the student's transcript to provide a comprehensive profile summary. You MUST output JSON only.",
        userPromptTemplate: "Analyze the following student data: {{student_data}}",
        outputSchema: {
            type: "object",
            properties: {
                score: { type: "number", minimum: 0, maximum: 100, description: "Overall Competitiveness Score" },
                summary: { type: "string" },
                strengths: { type: "array", items: { type: "string" } },
                weaknesses: { type: "array", items: { type: "string" } }
            },
            required: ["score", "summary", "strengths"]
        }
    },
    {
        templateName: "academic_analysis",
        templateType: "academic",
        systemPrompt: "Analyze the academic performance. Calculate a score based on GPA and subject difficulty.",
        userPromptTemplate: "Grades: {{grades}}",
        outputSchema: {
            type: "object",
            properties: {
                score: { type: "number", minimum: 0, maximum: 100 },
                gpa_analysis: { type: "string" },
                subject_scores: {
                    type: "array",
                    items: {
                        type: "object",
                        properties: { subject: { type: "string" }, score: { type: "number" } }
                    }
                }
            }
        }
    },
    {
        templateName: "activity_analysis",
        templateType: "activity",
        systemPrompt: "Evaluate extracurricular activities. Assign a score for leadership and consistency.",
        userPromptTemplate: "Activities: {{activities}}",
        outputSchema: {
            type: "object",
            properties: {
                score: { type: "number", minimum: 0, maximum: 100 },
                leadership_rating: { type: "string" },
                consistency_rating: { type: "string" }
            }
        }
    }
];

async function seed() {
    await AppDataSource.initialize();
    const repo = AppDataSource.getRepository(PromptTemplate);

    for (const p of PROMPTS) {
        const exists = await repo.findOne({ where: { templateName: p.templateName } });
        if (!exists) {
            const prompt = repo.create(p);
            await repo.save(prompt);
            console.log(`Created prompt: ${p.templateName}`);
        } else {
            console.log(`Skipped: ${p.templateName}`);
        }
    }

    await AppDataSource.destroy();
}

seed();
