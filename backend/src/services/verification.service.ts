import { AppDataSource } from '../config/data-source';
import { VerificationCode, VerificationType, VerificationPurpose } from '../entities/VerificationCode';
import { LessThan, MoreThan } from 'typeorm';
import { emailService } from './email.service';
import { aligoService } from './aligo.service';

const verificationRepo = AppDataSource.getRepository(VerificationCode);

// IP-based rate limiting (in-memory, resets on restart)
const ipAttempts: Map<string, { count: number; resetAt: number }> = new Map();
const IP_MAX_ATTEMPTS = 20;
const IP_WINDOW_MS = 60 * 60 * 1000; // 1 hour

function checkIpRateLimit(ip: string): boolean {
    const now = Date.now();
    const record = ipAttempts.get(ip);

    if (!record || now > record.resetAt) {
        ipAttempts.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS });
        return true;
    }

    if (record.count >= IP_MAX_ATTEMPTS) {
        return false;
    }

    record.count++;
    return true;
}

// Cleanup expired codes every hour
setInterval(async () => {
    try {
        const deleted = await cleanupExpiredCodes();
        if (deleted > 0) {
            console.log(`[Verification] Cleaned up ${deleted} expired codes`);
        }
    } catch (e) {
        console.error('[Verification] Cleanup error:', e);
    }
}, 60 * 60 * 1000);

// 6자리 랜덤 숫자 생성
function generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// 인증번호 발송 (이메일 또는 SMS)
export async function sendVerificationCode(
    target: string,
    type: VerificationType,
    purpose: VerificationPurpose,
    ipAddress?: string
): Promise<{ success: boolean; message: string; expiresIn: number }> {
    // IP rate limit check
    if (ipAddress && !checkIpRateLimit(ipAddress)) {
        return {
            success: false,
            message: '너무 많은 요청입니다. 1시간 후에 다시 시도해주세요.',
            expiresIn: 0
        };
    }

    // 1분 내 재발송 방지
    const recentCode = await verificationRepo.findOne({
        where: {
            target,
            purpose,
            createdAt: MoreThan(new Date(Date.now() - 60 * 1000))
        },
        order: { createdAt: 'DESC' }
    });

    if (recentCode) {
        return {
            success: false,
            message: '1분 후에 다시 시도해주세요.',
            expiresIn: 0
        };
    }

    // 하루 최대 10회 제한
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dailyCount = await verificationRepo.count({
        where: {
            target,
            createdAt: MoreThan(today)
        }
    });

    if (dailyCount >= 10) {
        return {
            success: false,
            message: '일일 발송 한도를 초과했습니다. 내일 다시 시도해주세요.',
            expiresIn: 0
        };
    }

    const code = generateCode();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5분 유효

    const verification = verificationRepo.create({
        type,
        purpose,
        target,
        code,
        expiresAt,
        ipAddress
    });

    await verificationRepo.save(verification);

    // 실제 발송 로직 (개발 환경에서는 콘솔 출력)
    if (type === VerificationType.EMAIL) {
        await sendEmailCode(target, code);
    } else {
        await sendSmsCode(target, code);
    }

    return {
        success: true,
        message: type === VerificationType.EMAIL
            ? '이메일로 인증번호가 발송되었습니다.'
            : 'SMS로 인증번호가 발송되었습니다.',
        expiresIn: 300 // 5분
    };
}

// 인증번호 확인
export async function verifyCode(
    target: string,
    code: string,
    purpose: VerificationPurpose,
    ipAddress?: string
): Promise<{ success: boolean; message: string; verificationId?: string }> {
    // IP rate limit check for verification attempts
    if (ipAddress && !checkIpRateLimit(ipAddress)) {
        return {
            success: false,
            message: '너무 많은 요청입니다. 1시간 후에 다시 시도해주세요.'
        };
    }
    const verification = await verificationRepo.findOne({
        where: {
            target,
            purpose,
            isUsed: false,
            expiresAt: MoreThan(new Date())
        },
        order: { createdAt: 'DESC' }
    });

    if (!verification) {
        return {
            success: false,
            message: '인증번호가 만료되었거나 존재하지 않습니다.'
        };
    }

    // 시도 횟수 체크 (5회 초과 시 차단)
    if (verification.attemptCount >= 5) {
        return {
            success: false,
            message: '인증 시도 횟수를 초과했습니다. 새 인증번호를 요청해주세요.'
        };
    }

    // 시도 횟수 증가
    verification.attemptCount += 1;
    await verificationRepo.save(verification);

    if (verification.code !== code) {
        return {
            success: false,
            message: `인증번호가 일치하지 않습니다. (${5 - verification.attemptCount}회 남음)`
        };
    }

    // 인증 성공
    verification.isVerified = true;
    verification.isUsed = true;
    verification.verifiedAt = new Date();
    await verificationRepo.save(verification);

    return {
        success: true,
        message: '인증이 완료되었습니다.',
        verificationId: verification.id
    };
}

// 인증 완료 여부 확인
export async function isVerified(verificationId: string): Promise<boolean> {
    const verification = await verificationRepo.findOne({
        where: { id: verificationId, isVerified: true }
    });
    return !!verification;
}

// 만료된 코드 정리 (스케줄러용)
export async function cleanupExpiredCodes(): Promise<number> {
    const result = await verificationRepo.delete({
        expiresAt: LessThan(new Date(Date.now() - 24 * 60 * 60 * 1000)) // 24시간 이상 지난 것
    });
    return result.affected || 0;
}

// ============ 발송 로직 ============

async function sendEmailCode(email: string, code: string): Promise<void> {
    // EmailService를 통한 실제 이메일 발송
    const success = await emailService.sendVerificationCode(email, code);
    if (!success) {
        console.error(`[Verification] 이메일 발송 실패: ${email}`);
    }
}

async function sendSmsCode(phone: string, code: string): Promise<void> {
    // 알리고 SMS 서비스 사용
    const success = await aligoService.sendVerificationCode(phone, code);
    if (!success) {
        console.error(`[Verification] SMS 발송 실패: ${phone}`);
    }
}
