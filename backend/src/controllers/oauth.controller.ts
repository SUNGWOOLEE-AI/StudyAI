import { Request, Response } from "express";
import { OAuthService } from "../services/oauth.service";

export class OAuthController {
    private oauthService = new OAuthService();

    getGoogleAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const { url } = await this.oauthService.getGoogleAuthUrl();
            res.redirect(url);
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: process.env.NODE_ENV === 'production' ? 'OAuth error' : error.message,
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
        } catch (error: any) {
            console.error("Google OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            const errorMsg = process.env.NODE_ENV === 'production' ? 'Authentication failed' : error.message;
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(errorMsg)}`);
        }
    };

    getKakaoAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const { url } = await this.oauthService.getKakaoAuthUrl();
            res.redirect(url);
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: process.env.NODE_ENV === 'production' ? 'OAuth error' : error.message,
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
        } catch (error: any) {
            console.error("Kakao OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            const errorMsg = process.env.NODE_ENV === 'production' ? 'Authentication failed' : error.message;
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(errorMsg)}`);
        }
    };

    getNaverAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const { url } = await this.oauthService.getNaverAuthUrl();
            res.redirect(url);
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: process.env.NODE_ENV === 'production' ? 'OAuth error' : error.message,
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
        } catch (error: any) {
            console.error("Naver OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            const errorMsg = process.env.NODE_ENV === 'production' ? 'Authentication failed' : error.message;
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(errorMsg)}`);
        }
    };
}
