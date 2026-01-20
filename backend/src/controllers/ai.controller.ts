import { Request, Response } from "express";
import { AIService } from "../services/ai.service";

const aiService = new AIService();

export class AIController {
    async performAnalysis(req: Request, res: Response) {
        try {
            const user = (req as any).user;
            const userId = user?.sub || req.body.userId;
            const { studentRecordId, jobType, provider } = req.body;

            if (!userId || !studentRecordId) {
                return res.status(400).json({ success: false, message: "Missing required fields" });
            }

            const job = await aiService.createJob(userId, studentRecordId, jobType, provider);
            res.status(202).json({ success: true, job });
        } catch (error: any) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    async getStatus(req: Request, res: Response) {
        try {
            const { jobId } = req.params;
            const job = await aiService.getJobStatus(jobId);
            if (!job) return res.status(404).json({ success: false, message: "Job not found" });

            res.status(200).json({ success: true, job });
        } catch (error: any) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    async getLatest(req: Request, res: Response) {
        try {
            const user = (req as any).user;
            const userId = (req.query.userId as string) || user?.sub;
            if (!userId) return res.status(400).json({ success: false, message: "UserId required" });

            const job = await aiService.getLatestJob(userId);
            if (!job) return res.status(404).json({ success: false, message: "No completed analysis found" });

            res.status(200).json({ success: true, job });
        } catch (error: any) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    async getConfig(req: Request, res: Response) {
        try {
            const config = aiService.getAvailableProviders();
            res.status(200).json({ success: true, config });
        } catch (error: any) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
}
