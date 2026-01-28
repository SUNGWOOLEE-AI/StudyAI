import { Request, Response } from "express";
import { OAuthService } from "../services/oauth.service";
import { getErrorMessage } from "../types/common";

const isProduction = process.env.NODE_ENV === 'production';

export class OAuthController {
    private oauthService = new OAuthService();

    getGoogleAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const { url } = await this.oauthService.getGoogleAuthUrl();
            res.redirect(url);
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: isProduction ? 'OAuth error' : getErrorMessage(error),
            });
        }
    };

    handleGoogleCallback = async (req: Request, res: Response): Promise<void> => {
        try {
            const { code, state } = req.query;

            if (!code || typeof code !== "string") {
                res.status(400).json({
                    success: false,
                    message: "Authorization code is required",
                });
                return;
            }

            if (!state || typeof state !== "string") {
                res.status(400).json({
                    success: false,
                    message: "State parameter is required",
                });
                return;
            }

            const { user, accessToken } = await this.oauthService.handleGoogleCallback(code, state);

            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/oauth/callback?token=${accessToken}&provider=google`);
        } catch (error: unknown) {
            console.error("Google OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            const errorMsg = isProduction ? 'Authentication failed' : getErrorMessage(error);
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(errorMsg)}`);
        }
    };

    getKakaoAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const { url } = await this.oauthService.getKakaoAuthUrl();
            res.redirect(url);
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: isProduction ? 'OAuth error' : getErrorMessage(error),
            });
        }
    };

    handleKakaoCallback = async (req: Request, res: Response): Promise<void> => {
        try {
            const { code, state } = req.query;

            if (!code || typeof code !== "string") {
                res.status(400).json({
                    success: false,
                    message: "Authorization code is required",
                });
                return;
            }

            if (!state || typeof state !== "string") {
                res.status(400).json({
                    success: false,
                    message: "State parameter is required",
                });
                return;
            }

            const { user, accessToken } = await this.oauthService.handleKakaoCallback(code, state);

            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/oauth/callback?token=${accessToken}&provider=kakao`);
        } catch (error: unknown) {
            console.error("Kakao OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            const errorMsg = isProduction ? 'Authentication failed' : getErrorMessage(error);
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(errorMsg)}`);
        }
    };

    getNaverAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const { url } = await this.oauthService.getNaverAuthUrl();
            res.redirect(url);
        } catch (error: unknown) {
            res.status(500).json({
                success: false,
                message: isProduction ? 'OAuth error' : getErrorMessage(error),
            });
        }
    };

    handleNaverCallback = async (req: Request, res: Response): Promise<void> => {
        try {
            const { code, state } = req.query;

            if (!code || typeof code !== "string") {
                res.status(400).json({
                    success: false,
                    message: "Authorization code is required",
                });
                return;
            }

            if (!state || typeof state !== "string") {
                res.status(400).json({
                    success: false,
                    message: "State parameter is required",
                });
                return;
            }

            const { user, accessToken } = await this.oauthService.handleNaverCallback(code, state);

            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/oauth/callback?token=${accessToken}&provider=naver`);
        } catch (error: unknown) {
            console.error("Naver OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            const errorMsg = isProduction ? 'Authentication failed' : getErrorMessage(error);
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(errorMsg)}`);
        }
    };
}
