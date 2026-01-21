import { AppDataSource } from "../config/data-source";
import { StudentRecord } from "../entities/StudentRecord";
import { User } from "../entities/User";
import fs from "fs";
const pdf = require("pdf-parse");
import path from "path";

export class UploadService {
    private recordRepository = AppDataSource.getRepository(StudentRecord);
    private userRepository = AppDataSource.getRepository(User);

    async uploadFile(userId: string, file: Express.Multer.File) {
        // Guest user bypass - allow demo/trial access without database user
        const isGuest = userId.startsWith('guest-');
        let user = null;

        if (!isGuest) {
            user = await this.userRepository.findOne({ where: { id: userId } });
            if (!user) throw new Error("User not found");
        }

        // EXTRACT TEXT FROM PDF
        const dataBuffer = fs.readFileSync(file.path);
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

        return record;
    }
}
