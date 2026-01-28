import { AppDataSource } from "../config/data-source";
import { User } from "../entities/User";
import jwt from "jsonwebtoken";
import crypto from "crypto";

// In-memory state store (use Redis in production)
const oauthStates = new Map<string, { provider: string; createdAt: number }>();
const STATE_TTL = 10 * 60 * 1000; // 10 minutes

// Cleanup expired states
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of oauthStates.entries()) {
        if (now - value.createdAt > STATE_TTL) {
            oauthStates.delete(key);
        }
    }
}, 5 * 60 * 1000); // Every 5 minutes

function generateState(provider: string): string {
    const state = crypto.randomBytes(32).toString('hex');
    oauthStates.set(state, { provider, createdAt: Date.now() });
    return state;
}

function validateState(state: string, expectedProvider: string): boolean {
    const entry = oauthStates.get(state);
    if (!entry) return false;
    if (entry.provider !== expectedProvider) return false;
    if (Date.now() - entry.createdAt > STATE_TTL) {
        oauthStates.delete(state);
        return false;
    }
    oauthStates.delete(state); // One-time use
    return true;
}

export interface OAuthProfile {
    provider: string;
    id: string;
    email: string;
    name: string;
    picture?: string;
}

export interface GoogleTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    id_token: string;
    refresh_token?: string;
}

export interface KakaoTokenResponse {
    access_token: string;
    token_type: string;
    refresh_token: string;
    expires_in: number;
    scope: string;
    refresh_token_expires_in: number;
}

export interface NaverTokenResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
}

export class OAuthService {
    private userRepository = AppDataSource.getRepository(User);

    async getGoogleAuthUrl(): Promise<{ url: string; state: string }> {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        const redirectUri = process.env.GOOGLE_REDIRECT_URI;
        const scope = encodeURIComponent("openid email profile");
        const state = generateState('google');

        const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent&state=${state}`;
        return { url, state };
    }

    async handleGoogleCallback(code: string, state: string): Promise<{ user: User; accessToken: string }> {
        if (!validateState(state, 'google')) {
            throw new Error('Invalid or expired OAuth state');
        }
        const tokenResponse = await this.getGoogleTokens(code);
        const profile = await this.getGoogleProfile(tokenResponse.access_token);

        return this.findOrCreateUser({
            provider: "google",
            id: profile.sub,
            email: profile.email,
            name: profile.name,
            picture: profile.picture,
        });
    }

    private async getGoogleTokens(code: string): Promise<GoogleTokenResponse> {
        const response = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                code,
                client_id: process.env.GOOGLE_CLIENT_ID!,
                client_secret: process.env.GOOGLE_CLIENT_SECRET!,
                redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
                grant_type: "authorization_code",
            }),
        });

        if (!response.ok) {
            throw new Error("Failed to get Google tokens");
        }

        return response.json();
    }

    private async getGoogleProfile(accessToken: string): Promise<any> {
        const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!response.ok) {
            throw new Error("Failed to get Google profile");
        }

        return response.json();
    }

    async getKakaoAuthUrl(): Promise<{ url: string; state: string }> {
        const clientId = process.env.KAKAO_CLIENT_ID;
        const redirectUri = process.env.KAKAO_REDIRECT_URI;
        const state = generateState('kakao');

        const url = `https://kauth.kakao.com/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&state=${state}`;
        return { url, state };
    }

    async handleKakaoCallback(code: string, state: string): Promise<{ user: User; accessToken: string }> {
        if (!validateState(state, 'kakao')) {
            throw new Error('Invalid or expired OAuth state');
        }
        const tokenResponse = await this.getKakaoTokens(code);
        const profile = await this.getKakaoProfile(tokenResponse.access_token);

        return this.findOrCreateUser({
            provider: "kakao",
            id: String(profile.id),
            email: profile.kakao_account?.email || `kakao_${profile.id}@kakao.local`,
            name: profile.properties?.nickname || profile.kakao_account?.profile?.nickname || "Kakao User",
            picture: profile.properties?.profile_image,
        });
    }

    private async getKakaoTokens(code: string): Promise<KakaoTokenResponse> {
        const response = await fetch("https://kauth.kakao.com/oauth/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                grant_type: "authorization_code",
                client_id: process.env.KAKAO_CLIENT_ID!,
                redirect_uri: process.env.KAKAO_REDIRECT_URI!,
                code,
                client_secret: process.env.KAKAO_CLIENT_SECRET || "",
            }),
        });

        if (!response.ok) {
            throw new Error("Failed to get Kakao tokens");
        }

        return response.json();
    }

    private async getKakaoProfile(accessToken: string): Promise<any> {
        const response = await fetch("https://kapi.kakao.com/v2/user/me", {
            headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!response.ok) {
            throw new Error("Failed to get Kakao profile");
        }

        return response.json();
    }

    async getNaverAuthUrl(): Promise<{ url: string; state: string }> {
        const clientId = process.env.NAVER_CLIENT_ID;
        const redirectUri = process.env.NAVER_REDIRECT_URI;
        const state = generateState('naver');

        const url = `https://nid.naver.com/oauth2.0/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri!)}&state=${state}`;
        return { url, state };
    }

    async handleNaverCallback(code: string, state: string): Promise<{ user: User; accessToken: string }> {
        if (!validateState(state, 'naver')) {
            throw new Error('Invalid or expired OAuth state');
        }
        const tokenResponse = await this.getNaverTokens(code, state);
        const profile = await this.getNaverProfile(tokenResponse.access_token);

        return this.findOrCreateUser({
            provider: "naver",
            id: profile.response.id,
            email: profile.response.email || `naver_${profile.response.id}@naver.local`,
            name: profile.response.name || profile.response.nickname || "Naver User",
            picture: profile.response.profile_image,
        });
    }

    private async getNaverTokens(code: string, state: string): Promise<NaverTokenResponse> {
        const response = await fetch("https://nid.naver.com/oauth2.0/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                grant_type: "authorization_code",
                client_id: process.env.NAVER_CLIENT_ID!,
                client_secret: process.env.NAVER_CLIENT_SECRET!,
                code,
                state,
            }),
        });

        if (!response.ok) {
            throw new Error("Failed to get Naver tokens");
        }

        return response.json();
    }

    private async getNaverProfile(accessToken: string): Promise<any> {
        const response = await fetch("https://openapi.naver.com/v1/nid/me", {
            headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!response.ok) {
            throw new Error("Failed to get Naver profile");
        }

        return response.json();
    }

    private async findOrCreateUser(profile: OAuthProfile): Promise<{ user: User; accessToken: string }> {
        let user = await this.userRepository.findOne({
            where: { oauthProvider: profile.provider, oauthId: profile.id },
        });

        if (!user) {
            user = await this.userRepository.findOne({
                where: { email: profile.email },
            });

            if (user) {
                user.oauthProvider = profile.provider;
                user.oauthId = profile.id;
                await this.userRepository.save(user);
            } else {
                user = this.userRepository.create({
                    email: profile.email,
                    name: profile.name,
                    oauthProvider: profile.provider,
                    oauthId: profile.id,
                    role: "user",
                    isActive: true,
                });
                await this.userRepository.save(user);
            }
        }

        const accessToken = this.generateToken(user);

        return { user, accessToken };
    }

    private generateToken(user: User): string {
        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };

        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET environment variable is required");
        }

        return jwt.sign(payload, secret, { expiresIn: "24h" });
    }
}
