import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JwtPayload } from "../types/common";

// JWT Secret 필수 - 환경변수 미설정 시 서버 시작 실패
const secret = process.env.JWT_SECRET;
if (!secret) {
    throw new Error("FATAL: JWT_SECRET environment variable is required");
}

// Express Request 타입 확장
export interface AuthenticatedUser {
    sub: string;
    email: string;
    role: string;
}

export interface AuthenticatedRequest extends Request {
    user?: AuthenticatedUser;
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ success: false, message: "Unauthorized: No token provided" });
        return;
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, secret) as JwtPayload;

        // Handle guest tokens (type: 'guest') - issued after verification
        if (decoded.type === 'guest') {
            (req as AuthenticatedRequest).user = {
                sub: decoded.sub,
                email: `${decoded.sub}@guest.local`,
                role: 'guest'
            };
            next();
            return;
        }

        // Regular user token
        (req as AuthenticatedRequest).user = {
            sub: decoded.sub,
            email: decoded.email || '',
            role: decoded.role || 'user',
        };
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: "Unauthorized: Invalid token" });
    }
};
