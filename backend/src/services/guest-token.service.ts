import jwt from 'jsonwebtoken';
import { isVerified } from './verification.service';

const GUEST_SECRET = process.env.JWT_SECRET || '';
const GUEST_TOKEN_EXPIRY = '2h';

export function generateGuestToken(sessionId: string, verificationId: string): string {
    return jwt.sign(
        { sub: sessionId, type: 'guest', verificationId },
        GUEST_SECRET,
        { expiresIn: GUEST_TOKEN_EXPIRY }
    );
}

export function verifyGuestToken(token: string): { sub: string; type: string; verificationId: string } | null {
    try {
        const decoded = jwt.verify(token, GUEST_SECRET) as any;
        if (decoded.type !== 'guest') return null;
        return decoded;
    } catch {
        return null;
    }
}

export async function createGuestToken(sessionId: string, verificationId: string): Promise<{ success: boolean; token?: string; message?: string }> {
    // Verify the verification ID is valid
    const verified = await isVerified(verificationId);
    if (!verified) {
        return { success: false, message: '유효하지 않은 인증입니다.' };
    }

    const token = generateGuestToken(sessionId, verificationId);
    return { success: true, token };
}
