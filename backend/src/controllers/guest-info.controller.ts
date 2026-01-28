import { Request, Response } from "express";
import { GuestInfoService, GuestInfoInput } from "../services/guest-info.service";
import { ConsentService } from "../services/consent.service";
import { isVerified } from "../services/verification.service";
import { getErrorMessage } from "../types/common";

export class GuestInfoController {
    private guestInfoService = new GuestInfoService();
    private consentService = new ConsentService();

    createGuestSession = async (req: Request, res: Response): Promise<void> => {
        try {
            const { studentName, schoolName, grade, contactPhone, contactEmail } = req.body;

            // 이름은 필수
            if (!studentName) {
                res.status(400).json({
                    success: false,
                    message: "Student name is required",
                });
                return;
            }

            // 이메일 또는 전화번호 중 하나는 필수
            if (!contactPhone && !contactEmail) {
                res.status(400).json({
                    success: false,
                    message: "Phone or email is required",
                });
                return;
            }

            // 이메일이 제공된 경우 형식 검증
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (contactEmail && !emailRegex.test(contactEmail)) {
                res.status(400).json({
                    success: false,
                    message: "Invalid email format",
                });
                return;
            }

            // 전화번호가 제공된 경우 형식 검증
            const phoneRegex = /^[0-9\-+\s()]+$/;
            if (contactPhone && !phoneRegex.test(contactPhone)) {
                res.status(400).json({
                    success: false,
                    message: "Invalid phone number format",
                });
                return;
            }

            const ipAddress = req.ip || req.socket.remoteAddress;
            const userAgent = req.headers["user-agent"];

            const input: GuestInfoInput = {
                studentName,
                schoolName,
                grade,
                contactPhone,
                contactEmail,
                ipAddress,
                userAgent,
            };

            const guestSession = await this.guestInfoService.createGuestSession(input);

            res.json({
                success: true,
                data: {
                    sessionId: guestSession.sessionId,
                    studentBasicInfo: {
                        id: guestSession.studentBasicInfo.id,
                        studentName: guestSession.studentBasicInfo.studentName,
                        schoolName: guestSession.studentBasicInfo.schoolName,
                        grade: guestSession.studentBasicInfo.grade,
                        contactEmail: guestSession.studentBasicInfo.contactEmail,
                    },
                },
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };

    getGuestInfo = async (req: Request, res: Response): Promise<void> => {
        try {
            const { sessionId } = req.params;
            const verificationId = req.query.verificationId as string;

            if (!sessionId) {
                res.status(400).json({
                    success: false,
                    message: "Session ID is required",
                });
                return;
            }

            // Require verification to access guest info (prevent enumeration)
            if (!verificationId) {
                res.status(401).json({
                    success: false,
                    message: "Verification required",
                });
                return;
            }

            const verified = await isVerified(verificationId);
            if (!verified) {
                res.status(401).json({
                    success: false,
                    message: "Invalid verification",
                });
                return;
            }

            const info = await this.guestInfoService.getGuestInfo(sessionId);

            if (!info) {
                res.status(404).json({
                    success: false,
                    message: "Guest session not found",
                });
                return;
            }

            res.json({
                success: true,
                data: {
                    id: info.id,
                    studentName: info.studentName,
                    schoolName: info.schoolName,
                    grade: info.grade,
                    contactEmail: info.contactEmail,
                    createdAt: info.createdAt,
                },
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };

    validateSession = async (req: Request, res: Response): Promise<void> => {
        try {
            const { sessionId } = req.params;

            if (!sessionId) {
                res.status(400).json({
                    success: false,
                    message: "Session ID is required",
                });
                return;
            }

            const isValid = await this.guestInfoService.validateGuestSession(sessionId);
            const consentStatus = await this.consentService.hasRequiredConsents(
                undefined,
                sessionId
            );

            res.json({
                success: true,
                data: {
                    isValid,
                    hasRequiredConsents: consentStatus.hasAll,
                    missingConsents: consentStatus.missing,
                    canProceed: isValid && consentStatus.hasAll,
                },
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };

    updateGuestInfo = async (req: Request, res: Response): Promise<void> => {
        try {
            const { sessionId } = req.params;
            const { studentName, schoolName, grade, contactPhone, contactEmail, verificationId } = req.body;

            if (!sessionId) {
                res.status(400).json({
                    success: false,
                    message: "Session ID is required",
                });
                return;
            }

            // Require verification to update guest info
            if (!verificationId) {
                res.status(401).json({
                    success: false,
                    message: "Verification required",
                });
                return;
            }

            const verified = await isVerified(verificationId);
            if (!verified) {
                res.status(401).json({
                    success: false,
                    message: "Invalid verification",
                });
                return;
            }

            const updated = await this.guestInfoService.updateGuestInfo(sessionId, {
                studentName,
                schoolName,
                grade,
                contactPhone,
                contactEmail,
            });

            if (!updated) {
                res.status(404).json({
                    success: false,
                    message: "Guest session not found",
                });
                return;
            }

            res.json({
                success: true,
                data: updated,
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };
}
