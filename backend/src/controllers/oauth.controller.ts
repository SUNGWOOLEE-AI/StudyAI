import { Request, Response } from "express";
import { OAuthService } from "../services/oauth.service";

export class OAuthController {
    private oauthService = new OAuthService();

    getGoogleAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const url = await this.oauthService.getGoogleAuthUrl();
            res.redirect(url);
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: error.message,
            });
        }
    };

    handleGoogleCallback = async (req: Request, res: Response): Promise<void> => {
        try {
            const { code } = req.query;

            if (!code || typeof code !== "string") {
                res.status(400).json({
                    success: false,
                    message: "Authorization code is required",
                });
                return;
            }

            const { user, accessToken } = await this.oauthService.handleGoogleCallback(code);

            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/oauth/callback?token=${accessToken}&provider=google`);
        } catch (error: any) {
            console.error("Google OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error.message)}`);
        }
    };

    getKakaoAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const url = await this.oauthService.getKakaoAuthUrl();
            res.redirect(url);
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: error.message,
            });
        }
    };

    handleKakaoCallback = async (req: Request, res: Response): Promise<void> => {
        try {
            const { code } = req.query;

            if (!code || typeof code !== "string") {
                res.status(400).json({
                    success: false,
                    message: "Authorization code is required",
                });
                return;
            }

            const { user, accessToken } = await this.oauthService.handleKakaoCallback(code);

            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/oauth/callback?token=${accessToken}&provider=kakao`);
        } catch (error: any) {
            console.error("Kakao OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error.message)}`);
        }
    };

    getNaverAuthUrl = async (req: Request, res: Response): Promise<void> => {
        try {
            const url = await this.oauthService.getNaverAuthUrl();
            res.redirect(url);
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: error.message,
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

            const { user, accessToken } = await this.oauthService.handleNaverCallback(
                code,
                (state as string) || ""
            );

            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/oauth/callback?token=${accessToken}&provider=naver`);
        } catch (error: any) {
            console.error("Naver OAuth error:", error);
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error.message)}`);
        }
    };
}
