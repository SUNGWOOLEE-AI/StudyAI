import { AppDataSource } from "../config/data-source";
import { StudentBasicInfo } from "../entities/StudentBasicInfo";
import { v4 as uuidv4 } from "uuid";

export interface GuestInfoInput {
    studentName: string;
    schoolName: string;
    grade?: string;
    contactPhone: string;
    contactEmail: string;
    ipAddress?: string;
    userAgent?: string;
}

export interface GuestSession {
    sessionId: string;
    studentBasicInfo: StudentBasicInfo;
}

export class GuestInfoService {
    private studentBasicInfoRepository = AppDataSource.getRepository(StudentBasicInfo);

    async createGuestSession(input: GuestInfoInput): Promise<GuestSession> {
        const guestSessionId = `guest-${uuidv4()}`;

        const studentBasicInfo = this.studentBasicInfoRepository.create({
            guestSessionId,
            studentName: input.studentName,
            schoolName: input.schoolName,
            grade: input.grade,
            contactPhone: input.contactPhone,
            contactEmail: input.contactEmail,
            ipAddress: input.ipAddress,
            userAgent: input.userAgent,
        });

        await this.studentBasicInfoRepository.save(studentBasicInfo);

        return {
            sessionId: guestSessionId,
            studentBasicInfo,
        };
    }

    async getGuestInfo(guestSessionId: string): Promise<StudentBasicInfo | null> {
        return await this.studentBasicInfoRepository.findOne({
            where: { guestSessionId },
        });
    }

    async updateGuestInfo(
        guestSessionId: string,
        input: Partial<GuestInfoInput>
    ): Promise<StudentBasicInfo | null> {
        const existingInfo = await this.studentBasicInfoRepository.findOne({
            where: { guestSessionId },
        });

        if (!existingInfo) {
            return null;
        }

        if (input.studentName) existingInfo.studentName = input.studentName;
        if (input.schoolName) existingInfo.schoolName = input.schoolName;
        if (input.grade !== undefined) existingInfo.grade = input.grade;
        if (input.contactPhone) existingInfo.contactPhone = input.contactPhone;
        if (input.contactEmail) existingInfo.contactEmail = input.contactEmail;

        return await this.studentBasicInfoRepository.save(existingInfo);
    }

    async validateGuestSession(guestSessionId: string): Promise<boolean> {
        const info = await this.studentBasicInfoRepository.findOne({
            where: { guestSessionId },
        });
        return !!info;
    }

    async findByEmail(email: string): Promise<StudentBasicInfo[]> {
        return await this.studentBasicInfoRepository.find({
            where: { contactEmail: email },
            order: { createdAt: "DESC" },
        });
    }

    async linkToUser(guestSessionId: string, userId: string): Promise<void> {
        await this.studentBasicInfoRepository.update(
            { guestSessionId },
            { userId }
        );
    }
}
