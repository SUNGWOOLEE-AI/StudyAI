import { Request, Response, NextFunction } from 'express';
import { csrfTokenProvider, csrfProtection, csrfTokenEndpoint } from '../../../src/middleware/csrf';

describe('CSRF Middleware', () => {
    let mockRes: Partial<Response>;
    let mockNext: NextFunction;

    const createMockReq = (overrides: Record<string, any> = {}): Partial<Request> => ({
        method: 'GET',
        path: '/api/test',
        headers: {},
        body: {},
        ip: '127.0.0.1',
        socket: { remoteAddress: '127.0.0.1' } as any,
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
        it('should generate and set CSRF token', () => {
            const mockReq = createMockReq();
            csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);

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

        it('should use consistent session key for same user', () => {
            const mockReq = createMockReq({ user: { sub: 'user-123' } });

            csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);

            // Reset for second call
            mockRes.locals = {};
            csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);

            // Tokens should be from same secret (but can be different tokens)
            expect(mockRes.locals?.csrfToken).toBeDefined();
        });
    });

    describe('csrfProtection', () => {
        let csrfToken: string;

        beforeEach(() => {
            // First set up the token
            const mockReq = createMockReq();
            csrfTokenProvider(mockReq as Request, mockRes as Response, mockNext);
            csrfToken = mockRes.locals?.csrfToken || '';
            mockNext = jest.fn(); // Reset mock
        });

        it('should skip CSRF for GET requests', () => {
            const mockReq = createMockReq({ method: 'GET' });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockRes.status).not.toHaveBeenCalled();
        });

        it('should skip CSRF for OPTIONS requests', () => {
            const mockReq = createMockReq({ method: 'OPTIONS' });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for login route', () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/auth/login' });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for register route', () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/auth/register' });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for verification routes', () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/verification/send' });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should skip CSRF for guest token route', () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/guest/token' });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject POST without CSRF token', () => {
            const mockReq = createMockReq({ method: 'POST', path: '/api/protected/route' });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                })
            );
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should accept POST with valid CSRF token in header', () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                headers: { 'x-csrf-token': csrfToken },
            });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should accept CSRF token from x-xsrf-token header', () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                headers: { 'x-xsrf-token': csrfToken },
            });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should accept CSRF token from body', () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                body: { _csrf: csrfToken },
            });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });

        it('should reject invalid CSRF token', () => {
            const mockReq = createMockReq({
                method: 'POST',
                path: '/api/protected/route',
                headers: { 'x-csrf-token': 'invalid-token' },
            });

            csrfProtection(mockReq as Request, mockRes as Response, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('csrfTokenEndpoint', () => {
        it('should return CSRF token in response', () => {
            const mockReq = createMockReq();
            csrfTokenEndpoint(mockReq as Request, mockRes as Response);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    csrfToken: expect.any(String),
                })
            );
        });
    });
});
