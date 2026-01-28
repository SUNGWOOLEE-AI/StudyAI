import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authMiddleware, AuthenticatedRequest } from '../../../src/middleware/auth';

describe('Auth Middleware', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let mockNext: NextFunction;
    const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-testing';

    beforeEach(() => {
        mockReq = {
            headers: {},
        };
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        mockNext = jest.fn();
    });

    describe('Token Validation', () => {
        it('should reject request without authorization header', () => {
            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockRes.json).toHaveBeenCalledWith({
                success: false,
                message: 'Unauthorized: No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject request with non-Bearer token', () => {
            mockReq.headers = { authorization: 'Basic some-token' };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockRes.json).toHaveBeenCalledWith({
                success: false,
                message: 'Unauthorized: No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject request with invalid token', () => {
            mockReq.headers = { authorization: 'Bearer invalid-token' };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockRes.json).toHaveBeenCalledWith({
                success: false,
                message: 'Unauthorized: Invalid token',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject request with expired token', () => {
            const expiredToken = jwt.sign(
                { sub: 'user-123', email: 'test@test.com', role: 'user' },
                JWT_SECRET,
                { expiresIn: '-1h' }
            );
            mockReq.headers = { authorization: `Bearer ${expiredToken}` };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('Regular User Token', () => {
        it('should accept valid user token and set user on request', () => {
            const payload = { sub: 'user-123', email: 'test@test.com', role: 'user' };
            const validToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
            mockReq.headers = { authorization: `Bearer ${validToken}` };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect((mockReq as AuthenticatedRequest).user).toBeDefined();
            expect((mockReq as AuthenticatedRequest).user?.sub).toBe('user-123');
            expect((mockReq as AuthenticatedRequest).user?.email).toBe('test@test.com');
            expect((mockReq as AuthenticatedRequest).user?.role).toBe('user');
        });
    });

    describe('Guest Token', () => {
        it('should accept valid guest token', () => {
            const guestPayload = { sub: 'guest-session-123', type: 'guest', verificationId: 'ver-456' };
            const guestToken = jwt.sign(guestPayload, JWT_SECRET, { expiresIn: '2h' });
            mockReq.headers = { authorization: `Bearer ${guestToken}` };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect((mockReq as AuthenticatedRequest).user).toBeDefined();
            expect((mockReq as AuthenticatedRequest).user?.sub).toBe('guest-session-123');
            expect((mockReq as AuthenticatedRequest).user?.role).toBe('guest');
        });

        it('should set guest email correctly', () => {
            const guestPayload = { sub: 'guest-abc', type: 'guest', verificationId: 'ver-789' };
            const guestToken = jwt.sign(guestPayload, JWT_SECRET, { expiresIn: '2h' });
            mockReq.headers = { authorization: `Bearer ${guestToken}` };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect((mockReq as AuthenticatedRequest).user?.email).toBe('guest-abc@guest.local');
        });
    });

    describe('Security', () => {
        it('should reject token signed with wrong secret', () => {
            const wrongSecretToken = jwt.sign(
                { sub: 'user-123', email: 'test@test.com', role: 'user' },
                'wrong-secret',
                { expiresIn: '1h' }
            );
            mockReq.headers = { authorization: `Bearer ${wrongSecretToken}` };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should not allow guest prefix bypass (old vulnerability)', () => {
            // This test ensures the old vulnerability is fixed
            // Previously, any userId starting with 'guest-' could bypass auth
            mockReq.headers = {};
            (mockReq as any).query = { userId: 'guest-malicious-user' };

            authMiddleware(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });
});
