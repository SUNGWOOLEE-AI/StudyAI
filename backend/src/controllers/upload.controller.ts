import { Request, Response } from "express";
import { UploadService } from "../services/upload.service";
import { AuthenticatedRequest } from "../middleware/auth";
import { getErrorMessage } from "../types/common";

const uploadService = new UploadService();

export class UploadController {
    async upload(req: Request, res: Response) {
        try {
            if (!req.file) throw new Error("No file uploaded");

            // Use the userId from the authenticated token
            const user = (req as AuthenticatedRequest).user;
            const userId = user?.sub || req.body.userId;

            if (!userId) throw new Error("User identity not found");

            const result = await uploadService.uploadFile(userId, req.file);
            res.status(201).json({ success: true, data: result });
        } catch (error: unknown) {
            res.status(400).json({ success: false, message: getErrorMessage(error) });
        }
    }
}
