import { Request, Response } from "express";
import { ConsentService, ConsentInput } from "../services/consent.service";
import { ConsentType } from "../entities/PrivacyConsent";
import { AuthenticatedRequest } from "../middleware/auth";
import { getErrorMessage } from "../types/common";

export class ConsentController {
    private consentService = new ConsentService();

    recordConsent = async (req: Request, res: Response): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const userId = authReq.user?.sub;
            const { guestSessionId, consents } = req.body;

            if (!consents || !Array.isArray(consents)) {
                res.status(400).json({
                    success: false,
                    message: "Consents array is required",
                });
                return;
            }

            const ipAddress = req.ip || req.socket.remoteAddress;
            const userAgent = req.headers["user-agent"];

            const inputs: ConsentInput[] = consents.map((consent: any) => ({
                userId: userId && !userId.startsWith("guest-") ? userId : undefined,
                guestSessionId: guestSessionId || (userId?.startsWith("guest-") ? userId : undefined),
                consentType: consent.consentType as ConsentType,
                consentVersion: consent.consentVersion,
                isConsented: consent.isConsented,
                consentText: consent.consentText,
                ipAddress,
                userAgent,
            }));

            const results = await this.consentService.recordMultipleConsents(inputs);

            res.json({
                success: true,
                data: results,
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };

    getConsentStatus = async (req: Request, res: Response): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const userId = authReq.user?.sub;
            const { guestSessionId } = req.query;

            const actualUserId = userId && !userId.startsWith("guest-") ? userId : undefined;
            const actualGuestSessionId = (guestSessionId as string) ||
                (userId?.startsWith("guest-") ? userId : undefined);

            const statuses = await this.consentService.getConsentStatus(
                actualUserId,
                actualGuestSessionId
            );

            res.json({
                success: true,
                data: statuses,
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };

    checkRequiredConsents = async (req: Request, res: Response): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const userId = authReq.user?.sub;
            const { guestSessionId } = req.query;

            const actualUserId = userId && !userId.startsWith("guest-") ? userId : undefined;
            const actualGuestSessionId = (guestSessionId as string) ||
                (userId?.startsWith("guest-") ? userId : undefined);

            const result = await this.consentService.hasRequiredConsents(
                actualUserId,
                actualGuestSessionId
            );

            res.json({
                success: true,
                data: result,
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };

    revokeConsent = async (req: Request, res: Response): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const userId = authReq.user?.sub;
            const { consentType, guestSessionId } = req.body;

            if (!consentType) {
                res.status(400).json({
                    success: false,
                    message: "Consent type is required",
                });
                return;
            }

            const actualUserId = userId && !userId.startsWith("guest-") ? userId : undefined;
            const actualGuestSessionId = guestSessionId ||
                (userId?.startsWith("guest-") ? userId : undefined);

            await this.consentService.revokeConsent(
                consentType as ConsentType,
                actualUserId,
                actualGuestSessionId
            );

            res.json({
                success: true,
                message: "Consent revoked successfully",
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };

    getConsentHistory = async (req: Request, res: Response): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const userId = authReq.user?.sub;
            const { guestSessionId } = req.query;

            const actualUserId = userId && !userId.startsWith("guest-") ? userId : undefined;
            const actualGuestSessionId = (guestSessionId as string) ||
                (userId?.startsWith("guest-") ? userId : undefined);

            const history = await this.consentService.getConsentHistory(
                actualUserId,
                actualGuestSessionId
            );

            res.json({
                success: true,
                data: history,
            });
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: getErrorMessage(error),
            });
        }
    };
}
