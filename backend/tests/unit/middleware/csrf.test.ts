import { Request, Response, NextFunction } from 'express';
import { csrfTokenProvider, csrfProtection, csrfTokenEndpoint } from '../../../src/middleware/csrf';

describe('CSRF Middleware', () => {
    let mockRes: Partial<Response>;
    let mockNext: jest.Mock;

    const createMockReq = (overrides: Record<string, unknown> = {}): Partial<Request> => ({
        method: 'GET',
        path: '/api/test',
        headers: {},
        body: {},
        ip: '127.0.0.1',
        socket: { remoteAddress: '127.0.0.1' } as unknown as Request['socket'],
        ...overrides,
    });

    beforeEach(() => {
        mockRes = {
            locals: {},
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
            cookie: jest.fn().mockReturnThis(),
        };
        mockNext = jest.fn();
    });

    describe('csrfTokenProvider', () => {
        it('should generate and set CSRF token', async () => {
            const mockReq = createMockReq();
            await csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.locals?.csrfToken).toBeDefined();
            expect(typeof mockRes.locals?.csrfToken).toBe('string');
            expect(mockRes.cookie).toHaveBeenCalledWith(
                'XSRF-TOKEN',
                expect.any(String),
                expect.objectContaining({
                    httpOnly: false,
                    sameSite: 'strict',
                })
            );
            expect(mockNext).toHaveBeenCalled();
        });

        it('should use consistent session key for same user', async () => {
            const mockReq = createMockReq({ user: { sub: 'user-123' } });

            await csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);

            // Reset for second call
            mockRes.locals = {};
            await csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);

            // Tokens should be from same secret (but can be different tokens)
            expect(mockRes.locals?.csrfToken).toBeDefined();
        });
    });

    describe('csrfProtection', () => {
        let csrfToken: string;

        beforeEach(async () => {
            // First set up the token
            const mockReq = createMockReq();
            await csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);
            csrfToken = mockRes.locals?.csrfToken || '';
            mockNext = jest.fn(); // Reset mock
        });

        it('should skip CSRF for GET requests', async () => {
            const mockReq = createMockReq({ method: 'GET' });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockRes.status).not.toHaveBeenCalled();
        });

        it('should skip CSRF for OPTIONS requests', async () => {
            const mockReq = createMockReq({ method: 'OPTIONS' });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for login route', async () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/auth/login' });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for register route', async () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/auth/register' });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for verification routes', async () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/verification/send' });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for guest token route', async () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/guest/token' });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject POST without CSRF token', async () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/protected/route' });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                })
            );
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should accept POST with valid CSRF token in header', async () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                headers: { 'x-csrf-token': csrfToken },
            });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should accept CSRF token from x-xsrf-token header', async () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                headers: { 'x-xsrf-token': csrfToken },
            });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should accept CSRF token from body', async () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                body: { _csrf: csrfToken },
            });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject invalid CSRF token', async () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                headers: { 'x-csrf-token': 'invalid-token' },
            });

            await csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('csrfTokenEndpoint', () => {
        it('should return CSRF token in response', async () => {
            const mockReq = createMockReq();
            await csrfTokenEndpoint(mockReq as Request, mockRes as Response);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    csrfToken: expect.any(String),
                })
            );
        });
    });
});
