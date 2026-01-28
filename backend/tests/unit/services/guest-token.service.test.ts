import { generateGuestToken, verifyGuestToken } from '../../../src/services/guest-token.service';
import jwt from 'jsonwebtoken';

// Mock the verification service
jest.mock('../../../src/services/verification.service', () => ({
    isVerified: jest.fn(),
}));

describe('Guest Token Service', () => {
    const testSessionId = 'test-session-123';
    const testVerificationId = 'test-verification-456';

    describe('generateGuestToken', () => {
        it('should generate a valid JWT token', () => {
            const token = generateGuestToken(testSessionId, testVerificationId);

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
        });

        it('should include correct payload in token', () => {
            const token = generateGuestToken(testSessionId, testVerificationId);
            const decoded = jwt.decode(token) as any;

            expect(decoded.sub).toBe(testSessionId);
            expect(decoded.type).toBe('guest');
            expect(decoded.verificationId).toBe(testVerificationId);
        });

        it('should set expiration time', () => {
            const token = generateGuestToken(testSessionId, testVerificationId);
            const decoded = jwt.decode(token) as any;

            expect(decoded.exp).toBeDefined();
            // Should expire in roughly 2 hours (7200 seconds)
            const now = Math.floor(Date.now() / 1000);
            expect(decoded.exp - now).toBeGreaterThan(7100);
            expect(decoded.exp - now).toBeLessThan(7300);
        });
    });

    describe('verifyGuestToken', () => {
        it('should verify a valid guest token', () => {
            const token = generateGuestToken(testSessionId, testVerificationId);
            const result = verifyGuestToken(token);

            expect(result).not.toBeNull();
            expect(result?.sub).toBe(testSessionId);
            expect(result?.type).toBe('guest');
            expect(result?.verificationId).toBe(testVerificationId);
        });

        it('should return null for invalid token', () => {
            const result = verifyGuestToken('invalid-token');

            expect(result).toBeNull();
        });

        it('should return null for expired token', () => {
            // Create an expired token
            const expiredToken = jwt.sign(
                { sub: testSessionId, type: 'guest', verificationId: testVerificationId },
                process.env.JWT_SECRET || 'test-jwt-secret-key-for-testing',
                { expiresIn: '-1h' }
            );

            const result = verifyGuestToken(expiredToken);

            expect(result).toBeNull();
        });

        it('should return null for non-guest token type', () => {
            const nonGuestToken = jwt.sign(
                { sub: testSessionId, type: 'user', verificationId: testVerificationId },
                process.env.JWT_SECRET || 'test-jwt-secret-key-for-testing',
                { expiresIn: '2h' }
            );

            const result = verifyGuestToken(nonGuestToken);

            expect(result).toBeNull();
        });

        it('should return null for token with wrong secret', () => {
            const wrongSecretToken = jwt.sign(
                { sub: testSessionId, type: 'guest', verificationId: testVerificationId },
                'wrong-secret',
                { expiresIn: '2h' }
            );

            const result = verifyGuestToken(wrongSecretToken);

            expect(result).toBeNull();
        });
    });
});
