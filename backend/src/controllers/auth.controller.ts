import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";
import { getErrorMessage } from "../types/common";

const authService = new AuthService();
const isProduction = process.env.NODE_ENV === 'production';

// Safe error messages for production (hide internal details)
const SAFE_MESSAGES: Record<string, string> = {
    'Invalid credentials': 'Invalid email or password',
    'User not found': 'Invalid email or password',
    'Email already exists': 'Registration failed. Please try again.',
};

function getSafeMessage(error: unknown): string {
    const message = getErrorMessage(error);
    if (!isProduction) return message;
    return SAFE_MESSAGES[message] || 'An error occurred. Please try again.';
}

export class AuthController {
    async register(req: Request, res: Response) {
        try {
            const result = await authService.register(req.body);
            res.status(201).json({ success: true, ...result });
        } catch (error: unknown) {
            console.error('[Auth] Registration error:', getErrorMessage(error));
            res.status(400).json({ success: false, message: getSafeMessage(error) });
        }
    }

    async login(req: Request, res: Response) {
        try {
            const result = await authService.login(req.body);
            res.status(200).json({ success: true, ...result });
        } catch (error: unknown) {
            console.error('[Auth] Login error:', getErrorMessage(error));
            res.status(401).json({ success: false, message: getSafeMessage(error) });
        }
    }
}
