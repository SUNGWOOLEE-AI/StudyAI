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

// Timeout wrapper for API calls (타이머 누수 방지)
const withTimeout = <T>(promise: Promise<T>, ms: number, errorMessage: string): Promise<T> => {
    let timer: NodeJS.Timeout;
    return Promise.race([
        promise.finally(() => clearTimeout(timer)),
        new Promise<T>((_, reject) => {
            timer = setTimeout(() => reject(new Error(errorMessage)), ms);
        })
    ]);
};

// Provider fallback order
const PROVIDER_FALLBACK_ORDER = ['deepseek', 'claude', 'gemini', 'openai', 'perplexity'];
const API_TIMEOUT_MS = 120000; // 120 seconds timeout (increased for bulk operations)
const BULK_EXTRACTION_TIMEOUT_MS = 180000; // 180 seconds for bulk extraction (large documents)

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

    // Sanitize user input to prevent prompt injection
    private sanitizeForPrompt(text: string): string {
        return text
            .replace(/```/g, '')           // Remove code blocks
            .replace(/#{3,}/g, '')         // Remove markdown headers
            .replace(/<\/?[^>]+(>|$)/g, '') // Remove HTML tags
            .replace(/\[INST\]/gi, '')     // Remove instruction markers
            .replace(/\[\/INST\]/gi, '')
            .replace(/<<SYS>>/gi, '')
            .replace(/<<\/SYS>>/gi, '')
            .slice(0, 100000);             // Limit input size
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
        // Guest user bypass - allow demo/trial access without database user
        const isGuest = userId.startsWith('guest-');
        let user = null;

        if (!isGuest) {
            user = await this.userRepository.findOne({ where: { id: userId } });
            if (!user) throw new Error("User not found");
        }

        const record = await this.recordRepository.findOne({ where: { id: recordId } });
        if (!record) throw new Error("Student Record not found");

        // Force use the provider from config if it exists
        const config = this.getAIConfig();
        const provider = config.active_provider || requestedProvider || "openai";

        const jobData: any = {
            studentRecord: record,
            studentRecordId: recordId,
            jobType,
            status: "pending",
            provider
        };

        // Only set user relation for non-guest users
        if (user) {
            jobData.user = user;
            jobData.userId = userId;
        }

        const job = this.jobRepository.create(jobData as Partial<AnalysisJob>);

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

        // Error log accumulator for frontend display
        const errorLogs: string[] = [];
        const addErrorLog = (phase: string, message: string) => {
            const timestamp = new Date().toISOString();
            const logEntry = `[${timestamp}] [${phase}] ${message}`;
            errorLogs.push(logEntry);
            this.logError(logEntry);
        };

        try {
            job.status = "processing";
            // Initialize progress tracking in job result for real-time status
            job.result = { progress: { phase: 'init', current: 0, total: 0, message: '분석 준비 중...' }, errorLogs: [] };
            await this.jobRepository.save(job);

            const promptsDir = path.join(process.cwd(), "prompts");

            // Update progress helper (safe - never throws)
            const updateProgress = async (phase: string, current: number, total: number, message: string) => {
                try {
                    job.result = {
                        ...job.result,
                        progress: { phase, current, total, message },
                        errorLogs
                    };
                    await this.jobRepository.save(job);
                } catch (e: any) {
                    this.logError(`Failed to update progress: ${e.message}`);
                }
            };

            let rawStudentData = (job.studentRecord.parsedData as any)?.text || "";
            const pdfBase64 = (job.studentRecord.parsedData as any)?.pdfBase64;

            // Image PDF fallback: if text extraction failed and we have PDF data, use Gemini Vision
            if (rawStudentData.trim().length < 50 && pdfBase64) {
                this.log("Image PDF detected - extracting text via Gemini Vision...");
                await updateProgress('ocr', 0, 1, '스캔 PDF 감지 - 텍스트 추출 중...');

                try {
                    rawStudentData = await this.extractTextFromImagePdf(pdfBase64);
                    this.log(`OCR complete: ${rawStudentData.length} characters extracted`);

                    // Update record: save OCR text, remove heavy base64 data
                    job.studentRecord.parsedData = {
                        text: rawStudentData,
                        raw_summary: rawStudentData.substring(0, 200) + "...",
                        isImagePdf: true,
                        ocrExtracted: true,
                    };
                    await this.recordRepository.save(job.studentRecord);
                    await updateProgress('ocr', 1, 1, `텍스트 추출 완료 (${rawStudentData.length}자)`);
                } catch (ocrError: any) {
                    addErrorLog('OCR', `스캔 PDF 텍스트 추출 실패: ${ocrError.message}`);
                    throw new Error(`Image PDF text extraction failed: ${ocrError.message}`);
                }
            }

            if (!rawStudentData || rawStudentData.trim().length < 50) {
                rawStudentData = "No text data";
            }

            const studentData = this.sanitizeForPrompt(rawStudentData);

            // --- PHASE 1: BULK EXTRACT ALL SUBJECTS' TEXT (WITH FALLBACK) ---
            this.log(`Phase 1: Bulk extracting all subjects for ${jobId} using ${provider}`);
            await updateProgress('extraction', 0, 1, '전체 과목 텍스트 추출 중...');

            let extractedSubjects: Array<{ subject_name: string; raw_text: string }> = [];
            let usedFallback = false;

            try {
                // Try bulk extraction first (faster, fewer API calls)
                const bulkExtractPrompt = fs.readFileSync(path.join(promptsDir, "bulk_subject_extraction_prompt.md"), "utf-8");
                const bulkExtractRes = await this.callAI(provider, bulkExtractPrompt, studentData, BULK_EXTRACTION_TIMEOUT_MS);
                extractedSubjects = bulkExtractRes.subjects || [];

                if (extractedSubjects.length === 0) {
                    throw new Error("Bulk extraction returned 0 subjects");
                }

                this.log(`Bulk extraction successful: ${extractedSubjects.length} subjects`);
            } catch (bulkError: any) {
                // Fallback to sequential extraction if bulk fails
                addErrorLog('Phase1-Bulk', `Bulk 추출 실패 (${bulkError.message}), 개별 추출로 전환...`);
                this.log(`Bulk extraction failed: ${bulkError.message}. Falling back to sequential extraction.`);
                usedFallback = true;

                await updateProgress('extraction', 0, 1, 'Bulk 추출 실패, 개별 추출 모드로 전환...');
                await sleep(1000);

                // Step 1: Get list of subject names
                const listPrompt = fs.readFileSync(path.join(promptsDir, "subject_list_extraction_prompt.md"), "utf-8");
                const listRes = await this.callAI(provider, listPrompt, studentData);
                const subjectNames: string[] = listRes.subjects || [];

                this.log(`Found ${subjectNames.length} subjects via fallback: ${subjectNames.join(', ')}`);

                // Step 2: Extract each subject's text individually
                const singleExtractPrompt = fs.readFileSync(path.join(promptsDir, "single_subject_extraction_prompt.md"), "utf-8");

                for (let i = 0; i < subjectNames.length; i++) {
                    const subjectName = subjectNames[i];
                    await updateProgress('extraction', i, subjectNames.length, `[${i + 1}/${subjectNames.length}] ${subjectName} 텍스트 추출 중...`);

                    try {
                        const prompt = singleExtractPrompt.replace(/\{subject_name\}/g, subjectName);
                        const extractRes = await this.callAI(provider, prompt, studentData);

                        if (extractRes.raw_text) {
                            extractedSubjects.push({
                                subject_name: extractRes.subject_name || subjectName,
                                raw_text: extractRes.raw_text
                            });
                        }
                        await sleep(1500); // Rate limit protection
                    } catch (e: any) {
                        addErrorLog(`Phase1-Extract-${subjectName}`, `개별 추출 실패: ${e.message}`);
                    }
                }
            }

            this.log(`Extracted ${extractedSubjects.length} subjects ${usedFallback ? '(via fallback)' : '(via bulk)'}`);
            await updateProgress('extraction', 1, 1, `${extractedSubjects.length}개 과목 텍스트 추출 완료 ${usedFallback ? '(개별 모드)' : ''}`);

            await sleep(2000);

            // --- PHASE 2: EXTRACT STUDENT BASIC INFO ---
            this.log(`Phase 2: Extracting student basic info for ${jobId}`);
            await updateProgress('info', 0, 1, '학생 기본 정보 추출 중...');

            const infoPrompt = `학생 생활기록부에서 학생 기본 정보를 JSON으로 추출하십시오.

[중요 규칙]
- 문서에 명시적으로 기재된 정보만 추출할 것. 절대로 추정, 계산, 추론하지 마십시오.
- 현재 날짜 기준으로 학년을 계산하지 마십시오. 문서에 "1학년"이라 적혀 있으면 "1학년"으로 추출하십시오.
- 문서에서 확인되지 않는 항목은 빈 문자열("")로 남기십시오.

반드시 아래 JSON 구조로 반환하십시오:
{
  "name": "성명",
  "school": "학교명",
  "grade": "문서에 기재된 학년 (예: 1학년)",
  "class_number": "반 (예: 3반)",
  "student_number": "번호 (예: 15번)",
  "enrollment_date": "입학일 (예: 2024년 3월 1일)",
  "curriculum": "교육과정 (예: 2015 개정 교육과정, 2022 개정 교육과정)",
  "grade_info": "문서에 기재된 학년/반/번호 요약 (예: 1학년 3반 15번)",
  "attendance_summary": "출결 요약 (예: 수업일수 190일, 결석 0일, 지각 2일, 조퇴 0일, 결과 0일)",
  "subjects_count": "세특 기록 과목 수"
}`;
            const infoRes = await this.callAI(provider, infoPrompt, studentData);

            await updateProgress('info', 1, 1, '학생 기본 정보 추출 완료');

            await sleep(2000);

            // --- PHASE 3: ANALYZE EACH SUBJECT (OPTIMIZED - uses only extracted text) ---
            const analyzedSubjects = [];
            const analysisRubric = fs.readFileSync(path.join(promptsDir, "ai_analysis_rubric.md"), "utf-8");
            const totalSubjects = extractedSubjects.length;

            this.log(`Phase 3: Analyzing ${totalSubjects} subjects for ${jobId} (OPTIMIZED - using extracted text only)`);

            for (let i = 0; i < extractedSubjects.length; i++) {
                const subjectData = extractedSubjects[i];
                const subjectName = this.sanitizeForPrompt(subjectData.subject_name || '');
                const rawText = this.sanitizeForPrompt(subjectData.raw_text || '');

                try {
                    await updateProgress('analysis', i, totalSubjects, `[${i + 1}/${totalSubjects}] ${subjectName} 분석 중...`);
                    this.log(`Analyzing subject ${i + 1}/${totalSubjects}: ${subjectName}`);

                    // OPTIMIZED: Analyze using only extracted text, not full document
                    const analysisPass = await this.callAI(
                        provider,
                        analysisRubric,
                        `학생 기본 정보: ${JSON.stringify(infoRes)}\n과목명: ${subjectName}\n원문 텍스트: ${rawText}\n\n위 내용을 분석하여 'subjects' 배열에 담긴 JSON으로 반환하십시오.`
                    );

                    if (analysisPass.subjects && analysisPass.subjects[0]) {
                        analyzedSubjects.push(analysisPass.subjects[0]);
                    }

                    await sleep(2000); // 2 second delay between subjects to avoid 429
                } catch (e: any) {
                    addErrorLog(`Phase3-${subjectName}`, `과목 분석 실패: ${e.message}`);
                    // Continue with next subject even if one fails
                }
            }

            await updateProgress('analysis', totalSubjects, totalSubjects, `${analyzedSubjects.length}개 과목 분석 완료`);

            const finalResult: any = {
                student_basic_info: infoRes,
                overall_summary: "종합 분석 중...",
                subjects: analyzedSubjects,
                errorLogs
            };

            // --- PHASE 4: OVERALL SUMMARY ---
            this.log(`Phase 4: Finalizing report for ${jobId}`);
            await updateProgress('summary', 0, 1, '종합 평가 생성 중...');

            const summaryPrompt = "제공된 과목별 분석 결과들을 바탕으로, 학종 공통 평가요소(학업역량·진로역량·공동체역량 3요소) 관점에서 학생 전체의 강점과 잠재력을 총평(4~6문장)으로 작성하십시오. 【학업역량】【진로역량】【공동체역량】 각 요소별 특징과 함께, 정량 성적(석차등급)과 세특의 정성적 우수성의 관계(정량-정성 괴리 여부)를 반드시 언급하십시오. 진로역량은 '전공 일치'가 아니라 '진로 탐색의 폭·깊이'로 평가합니다. AI 모델명은 노출하지 마십시오. 'overall_summary' 필드만 있는 JSON을 반환하십시오.";
            const summaryRes = await this.callAI(provider, summaryPrompt, JSON.stringify(analyzedSubjects));
            finalResult.overall_summary = summaryRes.overall_summary;

            await updateProgress('complete', 1, 1, '분석 완료!');

            job.result = finalResult;
            job.status = "completed";
            await this.jobRepository.save(job);

        } catch (error: any) {
            addErrorLog('Critical', `분석 실패: ${error.message}`);
            this.logError(`Analysis Failed for Job ${jobId}:`, error);
            job.status = "failed";
            job.errorMessage = error.message;
            job.result = { ...(job.result || {}), errorLogs };
            await this.jobRepository.save(job);
        }
    }

    private async callAI(provider: string, system: string, user: string, customTimeout?: number): Promise<any> {
        const availableProviders = this.getAvailableProviders();
        const timeout = customTimeout || API_TIMEOUT_MS;

        // Build fallback chain starting with requested provider
        const fallbackChain = [provider, ...PROVIDER_FALLBACK_ORDER.filter(p => p !== provider && (availableProviders as any)[p])];

        let lastError: Error | null = null;

        for (const currentProvider of fallbackChain) {
            try {
                this.log(`Attempting AI call with provider: ${currentProvider} (timeout: ${timeout / 1000}s)`);
                const result = await this.callAIProvider(currentProvider, system, user, timeout);
                return result;
            } catch (e: any) {
                lastError = e;
                this.logError(`Provider ${currentProvider} failed: ${e.message}`);

                // Check if it's a rate limit or quota error - try next provider
                if (e.message?.includes('429') || e.message?.includes('quota') || e.message?.includes('rate') || e.message?.includes('timeout')) {
                    this.log(`Provider ${currentProvider} rate limited or timed out. Trying fallback...`);
                    await sleep(1000); // Brief pause before trying next provider
                    continue;
                }

                // For other errors, also try fallback
                if (fallbackChain.indexOf(currentProvider) < fallbackChain.length - 1) {
                    this.log(`Trying next fallback provider...`);
                    await sleep(500);
                    continue;
                }
            }
        }

        throw lastError || new Error('All AI providers failed');
    }

    private async callAIProvider(provider: string, system: string, user: string, timeout: number): Promise<any> {
        switch (provider) {
            case "perplexity": return this.callPerplexity(system, user, timeout);
            case "claude": return this.callClaude(system, user, timeout);
            case "gemini": return this.callGemini(system, user, timeout);
            case "deepseek": return this.callDeepSeek(system, user, timeout);
            case "claude_cli": return this.callClaudeCli(system, user);
            case "openai": default: return this.callOpenAI(system, user, timeout);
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

    private async callOpenAI(system: string, user: string, timeout: number = API_TIMEOUT_MS) {
        const config = this.getAIConfig();
        const model = config.openai?.model || "gpt-4-turbo";
        const response = await withTimeout(
            this.openai.chat.completions.create({
                messages: [{ role: "system", content: system }, { role: "user", content: user }],
                model: model,
                response_format: { type: "json_object" },
            }),
            timeout,
            `OpenAI API timeout after ${timeout / 1000}s`
        );
        return JSON.parse(response.choices[0].message.content || "{}");
    }

    private async callDeepSeek(system: string, user: string, timeout: number = API_TIMEOUT_MS) {
        try {
            const config = this.getAIConfig();
            const modelName = config.deepseek?.model || "deepseek-chat";

            this.log(`Calling DeepSeek (${modelName}) with timeout ${timeout / 1000}s...`);

            const response = await withTimeout(
                this.deepseek.chat.completions.create({
                    model: modelName,
                    messages: [
                        { role: "system", content: system },
                        { role: "user", content: user }
                    ],
                    response_format: { type: "json_object" }
                }),
                timeout,
                `DeepSeek API timeout after ${timeout / 1000}s`
            );

            const text = response.choices[0].message.content || "{}";
            return this.parseJSONSafe(text);
        } catch (e: any) {
            this.logError(`DeepSeek Error: ${e.message}`);
            throw new Error("DeepSeek API Error: " + e.message);
        }
    }

    private async callPerplexity(system: string, user: string, timeout: number = API_TIMEOUT_MS) {
        try {
            const config = this.getAIConfig();
            const modelName = config.perplexity?.model || "sonar";

            this.log(`Calling Perplexity (${modelName}) with timeout ${timeout / 1000}s...`);

            const response = await withTimeout(
                this.perplexityClient.chat.completions.create({
                    model: modelName,
                    messages: [
                        { role: "system", content: system },
                        { role: "user", content: user }
                    ]
                }),
                timeout,
                `Perplexity API timeout after ${timeout / 1000}s`
            );

            const text = response.choices[0].message.content || "{}";
            return this.parseJSONSafe(text);
        } catch (e: any) {
            this.logError(`Perplexity Error: ${e.message}`);
            throw new Error("Perplexity API Error: " + e.message);
        }
    }

    private async callClaude(system: string, user: string, timeout: number = API_TIMEOUT_MS) {
        const config = this.getAIConfig();
        const model = config.claude?.model || "claude-3-5-sonnet-20241022";
        const msg = await withTimeout(
            this.anthropic.messages.create({
                model: model,
                max_tokens: 8192,
                system: system,
                messages: [{ role: "user", content: user }],
            }),
            timeout,
            `Claude API timeout after ${timeout / 1000}s`
        );
        const text = (msg.content[0] as any).text;
        return this.parseJSONSafe(text);
    }

    private async callGemini(system: string, user: string, timeout: number = API_TIMEOUT_MS) {
        let lastError: any;
        let delay = 2000;
        const maxRetries = 2; // Reduced retries since we have provider fallback
        const config = this.getAIConfig();
        const modelName = config.gemini?.model || "gemini-2.0-flash";

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const model = this.gemini.getGenerativeModel({
                    model: modelName,
                    generationConfig: { responseMimeType: "application/json" }
                });
                const prompt = `${system}\n\nUser Input:\n${user}`;
                const result = await withTimeout(
                    model.generateContent(prompt),
                    timeout,
                    `Gemini API timeout after ${timeout / 1000}s`
                );
                const response = await result.response;
                const text = response.text();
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

    private async extractTextFromImagePdf(pdfBase64: string): Promise<string> {
        this.log("Calling Gemini Vision for PDF text extraction...");

        const config = this.getAIConfig();
        const modelName = config.gemini?.model || "gemini-2.0-flash";
        const model = this.gemini.getGenerativeModel({ model: modelName });

        const result = await withTimeout(
            model.generateContent([
                {
                    inlineData: {
                        mimeType: "application/pdf",
                        data: pdfBase64,
                    },
                },
                {
                    text: "이 PDF 문서는 학생 생활기록부(생기부)입니다. 문서의 모든 텍스트를 원문 그대로 빠짐없이 추출해주세요. 과목별 세부능력 및 특기사항, 학생 기본정보(성명, 학교, 학년), 출결상황, 창의적 체험활동 등 모든 내용을 포함해주세요. 표 형식 데이터도 텍스트로 변환해주세요. 추출된 텍스트만 반환하고, 별도의 설명이나 요약은 하지 마세요.",
                },
            ]),
            180000, // 3 min timeout for large PDFs
            "Gemini Vision PDF text extraction timeout after 180s"
        );

        const response = await result.response;
        const text = response.text() || "";
        if (text.length < 50) {
            throw new Error(`Gemini extracted insufficient text (${text.length} chars)`);
        }
        return text;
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
