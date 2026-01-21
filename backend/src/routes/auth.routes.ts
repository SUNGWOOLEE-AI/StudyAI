import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { OAuthController } from "../controllers/oauth.controller";

const router = Router();
const authController = new AuthController();
const oauthController = new OAuthController();

router.post("/signup", authController.register.bind(authController));
router.post("/register", authController.register.bind(authController));
router.post("/login", authController.login.bind(authController));

router.get("/google", oauthController.getGoogleAuthUrl);
router.get("/google/callback", oauthController.handleGoogleCallback);

router.get("/kakao", oauthController.getKakaoAuthUrl);
router.get("/kakao/callback", oauthController.handleKakaoCallback);

router.get("/naver", oauthController.getNaverAuthUrl);
router.get("/naver/callback", oauthController.handleNaverCallback);

export default router;
