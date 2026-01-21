import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// JWT Secret 필수 - 환경변수 미설정 시 서버 시작 실패
const secret = process.env.JWT_SECRET;
if (!secret) {
    throw new Error("FATAL: JWT_SECRET environment variable is required");
}

// Express Request 타입 확장
export interface AuthenticatedRequest extends Request {
    user?: {
        sub: string;
        email: string;
        role: string;
    };
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    // Guest user bypass - allow demo/trial access without authentication
    const guestUserId = req.query.userId as string || req.body?.userId;
    if (guestUserId && guestUserId.startsWith('guest-')) {
        (req as AuthenticatedRequest).user = {
            sub: guestUserId,
            email: `${guestUserId}@guest.local`,
            role: 'guest'
        };
        next();
        return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ success: false, message: "Unauthorized: No token provided" });
        return;
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, secret) as AuthenticatedRequest["user"];
        (req as AuthenticatedRequest).user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: "Unauthorized: Invalid token" });
    }
};
