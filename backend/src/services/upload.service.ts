import { AppDataSource } from "../config/data-source";
import { StudentRecord } from "../entities/StudentRecord";
import { User } from "../entities/User";
import fs from "fs";
const pdf = require("pdf-parse");
import path from "path";

export class UploadService {
    private recordRepository = AppDataSource.getRepository(StudentRecord);
    private userRepository = AppDataSource.getRepository(User);

    private readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    private readonly ALLOWED_MIMETYPES = ['application/pdf'];
    private readonly PDF_MAGIC_BYTES = Buffer.from([0x25, 0x50, 0x44, 0x46]); // %PDF

    async uploadFile(userId: string, file: Express.Multer.File) {
        // Guest user bypass - allow demo/trial access without database user
        const isGuest = userId.startsWith('guest-');
        let user = null;

        if (!isGuest) {
            user = await this.userRepository.findOne({ where: { id: userId } });
            if (!user) throw new Error("User not found");
        }

        // File validation
        if (!file) throw new Error("No file uploaded");
        if (file.size > this.MAX_FILE_SIZE) {
            throw new Error(`File too large. Maximum size is ${this.MAX_FILE_SIZE / 1024 / 1024}MB`);
        }
        if (!this.ALLOWED_MIMETYPES.includes(file.mimetype)) {
            throw new Error("Invalid file type. Only PDF files are allowed");
        }

        // EXTRACT TEXT FROM PDF
        const dataBuffer = fs.readFileSync(file.path);

        // Verify PDF magic bytes (actual file content check)
        if (!dataBuffer.subarray(0, 4).equals(this.PDF_MAGIC_BYTES)) {
            fs.unlinkSync(file.path); // Clean up invalid file
            throw new Error("Invalid PDF file. File content does not match PDF format");
        }
        let parsedText = "";

        try {
            // Adjust for different import styles (CommonJS vs ESM via require)
            const parse = typeof pdf === 'function' ? pdf : pdf.default;
            if (typeof parse !== 'function') {
                throw new Error("pdf-parse is not correctly loaded");
            }
            const data = await parse(dataBuffer);
            parsedText = data.text || "";
            // Clean potential HTML garbage from PDF generation
            parsedText = parsedText.replace(/<[^>]*>/g, " ") // Remove HTML tags
                .replace(/document\.onreadystatechange.*/g, "") // Remove common script noise
                .replace(/\s+/g, " ") // Normalize whitespace
                .trim();
        } catch (e: any) {
            console.error("PDF Parse Error:", e);
            throw new Error(`PDF data extraction failed: ${e.message || 'Unknown error'}`);
        }

        // CREATE RECORD
        const recordData: any = {
            fileName: file.originalname,
            filePath: file.path,
            fileType: file.mimetype,
            parsedData: { text: parsedText, raw_summary: parsedText.substring(0, 200) + "..." },
            parsingStatus: "completed"
        };

        // Only set user relation for non-guest users
        if (user) {
            recordData.user = user;
            recordData.userId = userId;
        }

        const record = this.recordRepository.create(recordData);

        await this.recordRepository.save(record);

        // Clean up uploaded file after processing (privacy)
        try {
            if (fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
        } catch (cleanupErr) {
            console.error('[Upload] Failed to cleanup temp file:', cleanupErr);
        }

        return record;
    }
}
