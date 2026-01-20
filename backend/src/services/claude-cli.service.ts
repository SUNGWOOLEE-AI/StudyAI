
import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export class ClaudeCliService {
    private static instance: ClaudeCliService;
    private isInitialized = false;

    private constructor() { }

    public static getInstance(): ClaudeCliService {
        if (!ClaudeCliService.instance) {
            ClaudeCliService.instance = new ClaudeCliService();
        }
        return ClaudeCliService.instance;
    }

    public async initialize(): Promise<void> {
        if (this.isInitialized) return;

        // Check if claude is installed
        try {
            await this.runCommand('claude', ['--version']);
            this.isInitialized = true;
            console.log('[ClaudeCli] CLI tool found and initialized.');
        } catch (error) {
            console.error('[ClaudeCli] Failed to find claude CLI. Make sure it is installed and in PATH.');
            throw error;
        }
    }

    private runCommand(command: string, args: string[], cwd?: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const childProcess = spawn(command, args, {
                cwd,
                shell: true,
                env: { ...process.env, CI: 'true' } // Force non-interactive mode if supported
            });

            let stdout = '';
            let stderr = '';

            childProcess.stdout.on('data', (data) => {
                stdout += data.toString();
            });

            childProcess.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            childProcess.on('close', (code) => {
                if (code === 0) {
                    resolve(stdout.trim());
                } else {
                    reject(new Error(`Command failed with code ${code}\nSTDERR: ${stderr}`));
                }
            });

            // Set a timeout to prevent hanging
            setTimeout(() => {
                childProcess.kill();
                reject(new Error('Command timed out'));
            }, 600000); // 10 minutes timeout
        });
    }

    public async analyze(prompt: string): Promise<string> {
        if (!this.isInitialized) await this.initialize();

        // 1. Create a unique workspace for this job
        const timestamp = Date.now();
        const rand = Math.random().toString(36).substring(7);
        const workspaceDir = path.join(process.cwd(), 'tmp', `claude_job_${timestamp}_${rand}`);

        try {
            await fs.mkdir(workspaceDir, { recursive: true });

            // 2. Write CLAUDE.md (System Instructions)
            // We tell Claude strictly to output JSON.
            const instructions = `
# Analysis Instructions
You are a precise data analysis engine.
Your goal is to process the input provided in 'input.txt' and output VALID JSON only.
Do not output any conversational text, markdown formatting, or explanations.
Just the raw JSON object.
`;
            await fs.writeFile(path.join(workspaceDir, 'CLAUDE.md'), instructions, 'utf-8');

            // 3. Write Input Data
            await fs.writeFile(path.join(workspaceDir, 'input.txt'), prompt, 'utf-8');

            // 4. Run Claude CLI
            // -p (print) flag is used for non-interactive output
            console.log(`[ClaudeCli] Running analysis in ${workspaceDir}`);
            const cliArgs = ['-p', '"Read input.txt and analyze it according to CLAUDE.md. Output ONLY the JSON result."'];

            // IMPORTANT: 'claude' command must be in PATH
            // On Windows, spawned processes might behave differently. 
            // We use 'call claude' or just 'claude' depending on shell: true
            const output = await this.runCommand('claude', cliArgs, workspaceDir);

            // 5. Clean / Parse Output
            // Sometimes CLI tools output logs to stdout. We need to find the JSON.
            // A simple heuristic: find the first '{' and last '}'
            const jsonStart = output.indexOf('{');
            const jsonEnd = output.lastIndexOf('}');

            if (jsonStart === -1 || jsonEnd === -1) {
                console.error('[ClaudeCli] No JSON found in output:', output);
                throw new Error('No JSON found in Claude CLI output');
            }

            const jsonStr = output.substring(jsonStart, jsonEnd + 1);
            return jsonStr;

        } catch (error) {
            console.error('[ClaudeCli] Analysis failed:', error);
            throw error;
        } finally {
            // 6. Cleanup (Optional: keep for debugging if needed, but remove for now)
            try {
                // await fs.rm(workspaceDir, { recursive: true, force: true });
                // Keeping it for debugging purposes as per user request (they want to see the folder)
                // "cli와 대화를 하는게 아니야 미리 생기부 분석을 위한 폴더를 생성하고... 이 폴더(프로젝트)에는..."
                // So keeping the folder might be good for audit.
                console.log(`[ClaudeCli] Workspace preserved at: ${workspaceDir}`);
            } catch (cleanupError) {
                console.error('[ClaudeCli] Cleanup failed:', cleanupError);
            }
        }
    }
}
