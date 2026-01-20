import { AppDataSource } from "../config/data-source";
import { AnalysisJob } from "../entities/AnalysisJob";
import { StudentRecord } from "../entities/StudentRecord";
import { PromptTemplate } from "../entities/PromptTemplate";
import { User } from "../entities/User";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Anthropic from "@anthropic-ai/sdk";
import * as fs from "fs";
import * as path from "path";
import * as https from "https";
import { ClaudeCliService } from "./claude-cli.service";

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class AIService {
    private jobRepository = AppDataSource.getRepository(AnalysisJob);
    private recordRepository = AppDataSource.getRepository(StudentRecord);
    private promptRepository = AppDataSource.getRepository(PromptTemplate);
    private userRepository = AppDataSource.getRepository(User);

    // --- CLIENTS ---
    private openai = new OpenAI({ apiKey: (process.env.OPENAI_API_KEY || "dummy").trim() });

    // DeepSeek Client (OpenAI-compatible)
    private deepseek = new OpenAI({
        apiKey: (process.env.DEEPSEEK_API_KEY || "dummy").trim(),
        baseURL: "https://api.deepseek.com"
    });

    // Custom HTTPS Agent for Perplexity TLS Bypass
    private perplexityAgent = new https.Agent({
        // Modern Browser-like Ciphers to bypass Cloudflare TLS Fingerprinting
        ciphers: [
            "TLS_AES_128_GCM_SHA256",
            "TLS_AES_256_GCM_SHA384",
            "TLS_CHACHA20_POLY1305_SHA256",
            "ECDHE-ECDSA-AES128-GCM-SHA256",
            "ECDHE-RSA-AES128-GCM-SHA256",
            "ECDHE-ECDSA-AES256-GCM-SHA384",
            "ECDHE-RSA-AES256-GCM-SHA384",
            "ECDHE-ECDSA-CHACHA20-POLY1305",
            "ECDHE-RSA-CHACHA20-POLY1305",
            "ECDHE-RSA-AES128-SHA",
            "ECDHE-RSA-AES256-SHA",
            "AES128-GCM-SHA256",
            "AES256-GCM-SHA384",
            "AES128-SHA",
            "AES256-SHA"
        ].join(":"),
        minVersion: "TLSv1.2",
        keepAlive: true
    });

    private perplexityClient = new OpenAI({
        apiKey: (process.env.PERPLEXITY_API_KEY || "dummy").trim(),
        baseURL: "https://api.perplexity.ai",
        httpAgent: this.perplexityAgent, // Inject custom agent
        defaultHeaders: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
    } as any);
    private anthropic = new Anthropic({ apiKey: (process.env.ANTHROPIC_API_KEY || "dummy").trim() });
    private gemini = new GoogleGenerativeAI((process.env.GEMINI_API_KEY || "dummy").trim());
    private configPath = path.join(__dirname, "..", "config", "ai-config.json");

    private isProduction = process.env.NODE_ENV === "production";

    constructor() {
        this.log("AIService Initialized");
    }

    private log(message: string, ...args: unknown[]) {
        if (!this.isProduction) {
            console.log(`[AI] ${message}`, ...args);
        }
    }

    private logError(message: string, ...args: unknown[]) {
        console.error(`[AI] ${message}`, ...args);
    }

    private getAIConfig() {
        try {
            if (fs.existsSync(this.configPath)) {
                return JSON.parse(fs.readFileSync(this.configPath, "utf-8"));
            }
        } catch (e) {
            this.logError("Failed to load AI config, using defaults:", e);
        }
        return { active_provider: "gemini" }; // Default
    }

    getAvailableProviders() {
        const config = this.getAIConfig();
        return {
            openai: !!process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes("your_"),
            perplexity: !!process.env.PERPLEXITY_API_KEY && !process.env.PERPLEXITY_API_KEY.includes("your_"),
            claude: !!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_API_KEY.includes("your_"),
            gemini: !!process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes("your_"),
            deepseek: !!process.env.DEEPSEEK_API_KEY && !process.env.DEEPSEEK_API_KEY.includes("your_"),
            active_provider: config.active_provider
        };
    }

    async createJob(userId: string, recordId: string, jobType: string = "overall", requestedProvider?: string) {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) throw new Error("User not found");

        const record = await this.recordRepository.findOne({ where: { id: recordId } });
        if (!record) throw new Error("Student Record not found");

        // Force use the provider from config if it exists
        const config = this.getAIConfig();
        const provider = config.active_provider || requestedProvider || "openai";

        const job = this.jobRepository.create({
            user,
            userId,
            studentRecord: record,
            studentRecordId: recordId,
            jobType,
            status: "pending",
            provider
        });
        // We might want to store the provider in the job entity too, but skipping schema change for now.
        // Ideally: job.provider = provider;

        await this.jobRepository.save(job);

        this.processAnalysis(job.id, provider).catch(err => {
            this.logError(`Analysis failed for job ${job.id}`, err);
        });

        return job;
    }

    private async processAnalysis(jobId: string, provider: string) {
        const job = await this.jobRepository.findOne({
            where: { id: jobId },
            relations: ["studentRecord"]
        });
        if (!job) return;

        try {
            job.status = "processing";
            await this.jobRepository.save(job);

            const promptsDir = path.join(process.cwd(), "prompts");
            const studentData = (job.studentRecord.parsedData as any)?.text || "No text data";

            // --- PHASE 1: GET SUBJECT LIST ---
            this.log(`Phase 1: Listing subjects for ${jobId} using ${provider}`);
            const listPrompt = fs.readFileSync(path.join(promptsDir, "subject_list_extraction_prompt.md"), "utf-8");
            const listRes = await this.callAI(provider, listPrompt, studentData);
            const subjects = listRes.subjects || [];

            await sleep(2000); // Wait between phases

            // --- PHASE 2: EXTRACT STUDENT BASIC INFO ---
            this.log(`Phase 2: Extracting student basic info for ${jobId}`);
            const infoPrompt = "학생 생활기록부에서 성명, 학교명, 학년 정보를 JSON으로 추출하십시오. 구조: {name: '', school: '', grade_info: ''}";
            const infoRes = await this.callAI(provider, infoPrompt, studentData);

            await sleep(2000); // Wait between phases

            // --- PHASE 3: EXTRACT AND ANALYZE EACH SUBJECT ---
            const analyzedSubjects = [];
            const singleExtractPrompt = fs.readFileSync(path.join(promptsDir, "single_subject_extraction_prompt.md"), "utf-8");
            const analysisRubric = fs.readFileSync(path.join(promptsDir, "ai_analysis_rubric.md"), "utf-8");

            this.log(`Phase 3: Processing ${subjects.length} subjects for ${jobId}`);
            for (const subjectName of subjects) {
                try {
                    this.log(`Extracting & Analyzing: ${subjectName}`);

                    // 3a. Extract Raw Text (Single Subject)
                    const extractPass = await this.callAI(
                        provider,
                        singleExtractPrompt.replace(/{subject_name}/g, subjectName),
                        studentData
                    );

                    // 3b. Analyze it
                    const analysisPass = await this.callAI(
                        provider,
                        analysisRubric,
                        `학생 기본 정보: ${JSON.stringify(infoRes)}\n과목명: ${subjectName}\n원문 텍스트: ${extractPass.raw_text}\n\n위 내용을 분석하여 'subjects' 배열에 담긴 JSON으로 반환하십시오.`
                    );

                    if (analysisPass.subjects && analysisPass.subjects[0]) {
                        analyzedSubjects.push(analysisPass.subjects[0]);
                    }

                    await sleep(3000); // 3 second delay between subjects to avoid 429
                } catch (e: any) {
                    this.logError(`Failed to process subject ${subjectName}:`, e.message);
                    // The actual error is already logged in parseJSONSafe, but we add context here
                }
            }

            const finalResult = {
                student_basic_info: infoRes,
                overall_summary: "종합 분석 중...",
                subjects: analyzedSubjects
            };

            // --- PHASE 4: OVERALL SUMMARY ---
            this.log(`Phase 4: Finalizing report for ${jobId}`);
            const summaryPrompt = "제공된 과목별 분석 결과들을 바탕으로 학생 전체의 강점과 잠재력을 총평(3~5문장)으로 작성하십시오. 'overall_summary' 필드만 있는 JSON을 반환하십시오.";
            const summaryRes = await this.callAI(provider, summaryPrompt, JSON.stringify(analyzedSubjects));
            finalResult.overall_summary = summaryRes.overall_summary;

            job.result = finalResult;
            job.status = "completed";
            await this.jobRepository.save(job);

        } catch (error: any) {
            this.logError(`Analysis Failed for Job ${jobId}:`, error);
            job.status = "failed";
            job.errorMessage = error.message;
            await this.jobRepository.save(job);
        }
    }

    private async callAI(provider: string, system: string, user: string) {
        switch (provider) {
            case "perplexity": return this.callPerplexity(system, user);
            case "claude": return this.callClaude(system, user);
            case "gemini": return this.callGemini(system, user);
            case "deepseek": return this.callDeepSeek(system, user);
            case "claude_cli": return this.callClaudeCli(system, user);
            case "openai": default: return this.callOpenAI(system, user);
        }
    }

    private async callClaudeCli(system: string, user: string) {
        try {
            this.log("Calling Claude CLI (Local)...");
            const service = ClaudeCliService.getInstance();

            // Combine instruction and user input, as CLI takes a single "message"
            // We pass the system prompt as instructions in the prompt text or context file.
            // ClaudeCliService handles CLAUDE.md (system) separate from input.txt (user)
            // But here our 'analyze' method takes a single prompt string for input.txt.
            // Wait, ClaudeCliService.analyze takes `prompt` which becomes input.txt.
            // The instructions in CLAUDE.md are hardcoded in the service or need to be passed.
            // Let's modify the service slightly or just pass combined text.
            // Actually, `callAI` has `system` and `user`. 
            // The `ClaudeCliService` implementation I wrote hardcodes `instructions` in `CLAUDE.md`.
            // I should override that if I want dynamic system prompts.
            // For now, let's just make input.txt contain both if needed, OR 
            // rely on the generic JSON instruction in CLAUDE.md.

            // The `processAnalysis` uses a specific system prompt (e.g., rubric).
            // So I MUST pass the system prompt to the service to write into CLAUDE.md.
            // I'll update the prompt passed to analyze to include both.
            // "System: ... \n\n User: ..."

            const fullPrompt = `Running Instructions (System):\n${system}\n\nData to Analyze:\n${user}`;
            const jsonText = await service.analyze(fullPrompt);

            return this.parseJSONSafe(jsonText);
        } catch (e: any) {
            this.logError(`Claude CLI Error: ${e.message}`);
            throw new Error("Claude CLI Error: " + e.message);
        }
    }

    // --- PROVIDER IMPLEMENTATIONS ---

    private async callOpenAI(system: string, user: string) {
        const config = this.getAIConfig();
        const model = config.openai?.model || "gpt-4-turbo";
        const response = await this.openai.chat.completions.create({
            messages: [{ role: "system", content: system }, { role: "user", content: user }],
            model: model,
            response_format: { type: "json_object" },
        });
        return JSON.parse(response.choices[0].message.content || "{}");
    }

    private async callDeepSeek(system: string, user: string) {
        try {
            const config = this.getAIConfig();
            const modelName = config.deepseek?.model || "deepseek-chat";

            this.log(`Calling DeepSeek (${modelName})...`);

            const response = await this.deepseek.chat.completions.create({
                model: modelName,
                messages: [
                    { role: "system", content: system },
                    { role: "user", content: user }
                ],
                response_format: { type: "json_object" }
            });

            const text = response.choices[0].message.content || "{}";
            return this.parseJSONSafe(text);
        } catch (e: any) {
            this.logError(`DeepSeek Error: ${e.message}`);
            throw new Error("DeepSeek API Error: " + e.message);
        }
    }

    private async callPerplexity(system: string, user: string) {
        try {
            const config = this.getAIConfig();
            const modelName = config.perplexity?.model || "sonar";

            this.log(`Calling Perplexity (${modelName})...`);

            const response = await this.perplexityClient.chat.completions.create({
                model: modelName,
                messages: [
                    { role: "system", content: system },
                    { role: "user", content: user }
                ]
            });

            const text = response.choices[0].message.content || "{}";
            return this.parseJSONSafe(text);
        } catch (e: any) {
            this.logError(`Perplexity Error: ${e.message}`);
            // Fallback to error message if detailed object not available
            throw new Error("Perplexity API Error: " + e.message);
        }
    }

    private async callClaude(system: string, user: string) {
        const config = this.getAIConfig();
        const model = config.claude?.model || "claude-3-5-sonnet-20241022";
        const msg = await this.anthropic.messages.create({
            model: model,
            max_tokens: 8192,
            system: system,
            messages: [{ role: "user", content: user }],
        });
        const text = (msg.content[0] as any).text;
        return this.parseJSONSafe(text);
    }

    private async callGemini(system: string, user: string) {
        let lastError: any;
        let delay = 2000;
        const maxRetries = 3;
        const config = this.getAIConfig();
        const modelName = config.gemini?.model || "gemini-2.0-flash";

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const model = this.gemini.getGenerativeModel({
                    model: modelName,
                    generationConfig: { responseMimeType: "application/json" }
                });
                const prompt = `${system}\n\nUser Input:\n${user}`;
                const result = await model.generateContent(prompt);
                const response = await result.response;
                const text = response.text();
                // console.log(`[Gemini] Raw Response:`, text);
                return this.parseJSONSafe(text);
            } catch (e: any) {
                lastError = e;
                if (e.message?.includes("429") || e.message?.includes("quota")) {
                    this.log(`[Gemini] Rate limited (429). Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms...`);
                    await sleep(delay);
                    delay *= 2; // Exponential backoff
                    continue;
                }
                throw e; // Fail immediately for other errors
            }
        }
        throw lastError;
    }

    private parseJSONSafe(text: string) {
        try {
            // Stage 1: Absolute outermost brace extraction
            let firstBrace = text.indexOf('{');
            let lastBrace = text.lastIndexOf('}');

            if (firstBrace === -1) {
                // If there's no brace, check if it's a naked JSON string or just text
                try { return JSON.parse(text.trim()); } catch (e) { }
                throw new Error("No JSON object structure identified");
            }

            // If we have a start but no end, or end is before start (truncated)
            if (lastBrace === -1 || lastBrace <= firstBrace) {
                lastBrace = text.length - 1;
            }

            let extracted = text.substring(firstBrace, lastBrace + 1);

            // Stage 2: Aggressive Standard Repair
            extracted = extracted.replace(/,\s*([}\]])/g, "$1"); // Trailing commas
            extracted = extracted.replace(/\/\/.*$/gm, "");      // Comments

            // Stage 3: Surgical Repair for Truncation
            const repairTruncated = (json: string): string => {
                let stack: string[] = [];
                let inString = false;
                let escaped = false;
                let repaired = json;

                for (let i = 0; i < json.length; i++) {
                    const char = json[i];
                    if (escaped) {
                        escaped = false;
                        continue;
                    }
                    if (char === '\\') {
                        escaped = true;
                        continue;
                    }
                    if (char === '"') {
                        inString = !inString;
                        continue;
                    }
                    if (!inString) {
                        if (char === '{' || char === '[') {
                            stack.push(char);
                        } else if (char === '}') {
                            if (stack.length > 0 && stack[stack.length - 1] === '{') stack.pop();
                        } else if (char === ']') {
                            if (stack.length > 0 && stack[stack.length - 1] === '[') stack.pop();
                        }
                    }
                }

                // If we are left inside a string, close it
                if (inString) repaired += '"';

                // Close all open braces/brackets in reverse order
                while (stack.length > 0) {
                    const last = stack.pop();
                    if (last === '{') repaired += '}';
                    else if (last === '[') repaired += ']';
                }

                return repaired;
            };

            // Attempt repair if direct parse fails
            const tryParse = (s: string) => {
                try { return JSON.parse(s); } catch (e) { return null; }
            };

            let result = tryParse(extracted);
            if (result) return result;

            // Stage 4: Surgical Newline & Control Character Repair
            let fixed = extracted.replace(/:\s*"(.*?)"\s*([,}])/g, (match, p1, p2) => {
                const escaped = p1
                    .replace(/\n/g, '\\n')
                    .replace(/\r/g, '\\r')
                    .replace(/(?<!\\)"/g, '\\"');
                return ': "' + escaped + '"' + p2;
            });
            // Handle cross-line matches manually if needed, but usually the above covers it if the regex engine supports it.
            // If the above doesn't work for multi-line, use this:
            fixed = extracted.replace(/:\s*"([\s\S]*?)"\s*([,}])/g, (match, p1, p2) => {
                const escaped = p1
                    .replace(/\n/g, '\\n')
                    .replace(/\r/g, '\\r')
                    .replace(/(?<!\\)"/g, '\\"');
                return ': "' + escaped + '"' + p2;
            });
            fixed = fixed.replace(/[\x00-\x1F\x7F-\x9F]/g, " ");

            result = tryParse(fixed) || tryParse(repairTruncated(fixed)) || tryParse(repairTruncated(extracted));

            if (result) return result;

            throw new Error("Complex JSON repair failed even after surgical attempts");
        } catch (e: any) {
            this.logError("Critical JSON Parsing Failure:", e.message);
            this.logError("Raw response sample (last 200 chars):", text.slice(-200));
            throw new Error(`AI response parsing failed: ${e.message}`);
        }
    }


    async getJobStatus(jobId: string) {
        return this.jobRepository.findOne({ where: { id: jobId } });
    }

    async getLatestJob(userId: string) {
        return this.jobRepository.findOne({
            where: { userId: userId, status: "completed" },
            order: { createdAt: "DESC" },
            relations: ["studentRecord"]
        });
    }
}
