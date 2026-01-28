import { Request, Response, NextFunction } from 'express';
import Tokens from 'csrf';
import { JwtPayload } from '../types/common';

interface CsrfSecret {
    secret: string;
    createdAt: number;
}

interface RequestWithUser extends Request {
    user?: JwtPayload;
}

const tokens = new Tokens();

// In-memory store for CSRF secrets (use Redis in production for multi-instance)
const csrfSecrets = new Map<string, CsrfSecret>();
const SECRET_TTL = 2 * 60 * 60 * 1000; // 2 hours

// Cleanup expired secrets periodically
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of csrfSecrets.entries()) {
        if (now - value.createdAt > SECRET_TTL) {
            csrfSecrets.delete(key);
        }
    }
}, 30 * 60 * 1000); // Every 30 minutes

// Generate or retrieve CSRF secret for a session
function getOrCreateSecret(sessionKey: string): string {
    let entry = csrfSecrets.get(sessionKey);

    if (!entry || Date.now() - entry.createdAt > SECRET_TTL) {
        const secret = tokens.secretSync();
        entry = { secret, createdAt: Date.now() };
        csrfSecrets.set(sessionKey, entry);
    }

    return entry.secret;
}

// Get session key from request (use JWT sub or IP as fallback)
function getSessionKey(req: Request): string {
    const user = (req as RequestWithUser).user;
    if (user?.sub) return `user:${user.sub}`;

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    return `ip:${ip}`;
}

// Routes that should skip CSRF (public APIs, webhooks, etc.)
const CSRF_SKIP_ROUTES = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/verification/send',
    '/api/verification/verify',
    '/api/guest/token',
    '/api/guest/info',
    '/health',
    '/',
];

const CSRF_SKIP_PREFIXES = [
    '/api/oauth/',      // OAuth callbacks
    '/api/webhook/',    // External webhooks
];

function shouldSkipCsrf(path: string, method: string): boolean {
    // Skip for GET, HEAD, OPTIONS (safe methods)
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;

    // Skip specific routes
    if (CSRF_SKIP_ROUTES.includes(path)) return true;

    // Skip prefixes
    for (const prefix of CSRF_SKIP_PREFIXES) {
        if (path.startsWith(prefix)) return true;
    }

    return false;
}

// Middleware to provide CSRF token
export function csrfTokenProvider(req: Request, res: Response, next: NextFunction): void {
    const sessionKey = getSessionKey(req);
    const secret = getOrCreateSecret(sessionKey);
    const token = tokens.create(secret);

    // Attach to response for client to use
    res.locals.csrfToken = token;

    // Set as cookie for SPA to read
    res.cookie('XSRF-TOKEN', token, {
        httpOnly: false, // Allow JS to read
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: SECRET_TTL,
    });

    next();
}

// Middleware to validate CSRF token
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
    // Skip for safe methods and excluded routes
    if (shouldSkipCsrf(req.path, req.method)) {
        next();
        return;
    }

    const sessionKey = getSessionKey(req);
    const entry = csrfSecrets.get(sessionKey);

    if (!entry) {
        res.status(403).json({ success: false, message: 'CSRF session not found. Please refresh the page.' });
        return;
    }

    // Get token from header or body
    const token = req.headers['x-csrf-token'] as string
        || req.headers['x-xsrf-token'] as string
        || req.body?._csrf;

    if (!token) {
        res.status(403).json({ success: false, message: 'CSRF token missing' });
        return;
    }

    if (!tokens.verify(entry.secret, token)) {
        res.status(403).json({ success: false, message: 'CSRF token invalid' });
        return;
    }

    next();
}

// Endpoint to get fresh CSRF token
export function csrfTokenEndpoint(req: Request, res: Response): void {
    const sessionKey = getSessionKey(req);
    const secret = getOrCreateSecret(sessionKey);
    const token = tokens.create(secret);

    res.json({ csrfToken: token });
}
