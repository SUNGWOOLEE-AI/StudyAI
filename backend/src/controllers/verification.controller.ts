import { Request, Response } from 'express';
import { sendVerificationCode, verifyCode } from '../services/verification.service';
import { VerificationType, VerificationPurpose } from '../entities/VerificationCode';

// 인증번호 발송 요청
export async function requestVerification(req: Request, res: Response) {
    try {
        const { target, type, purpose } = req.body;

        // 입력 검증
        if (!target || !type || !purpose) {
            return res.status(400).json({
                success: false,
                message: '필수 항목이 누락되었습니다.'
            });
        }

        // 타입 검증
        if (!Object.values(VerificationType).includes(type)) {
            return res.status(400).json({
                success: false,
                message: '유효하지 않은 인증 타입입니다.'
            });
        }

        if (!Object.values(VerificationPurpose).includes(purpose)) {
            return res.status(400).json({
                success: false,
                message: '유효하지 않은 인증 목적입니다.'
            });
        }

        // 이메일/전화번호 형식 검증
        if (type === VerificationType.EMAIL) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(target)) {
                return res.status(400).json({
                    success: false,
                    message: '유효한 이메일 주소를 입력해주세요.'
                });
            }
        } else if (type === VerificationType.SMS) {
            const phoneRegex = /^01[0-9]-?[0-9]{3,4}-?[0-9]{4}$/;
            if (!phoneRegex.test(target.replace(/-/g, ''))) {
                return res.status(400).json({
                    success: false,
                    message: '유효한 전화번호를 입력해주세요.'
                });
            }
        }

        const ipAddress = req.ip || req.headers['x-forwarded-for'] as string;
        const result = await sendVerificationCode(target, type, purpose, ipAddress);

        return res.status(result.success ? 200 : 429).json(result);
    } catch (error) {
        console.error('Verification request error:', error);
        return res.status(500).json({
            success: false,
            message: '인증번호 발송 중 오류가 발생했습니다.'
        });
    }
}

// 인증번호 확인
export async function confirmVerification(req: Request, res: Response) {
    try {
        const { target, code, purpose } = req.body;

        if (!target || !code || !purpose) {
            return res.status(400).json({
                success: false,
                message: '필수 항목이 누락되었습니다.'
            });
        }

        if (!/^\d{6}$/.test(code)) {
            return res.status(400).json({
                success: false,
                message: '인증번호는 6자리 숫자입니다.'
            });
        }

        const ipAddress = req.ip || req.headers['x-forwarded-for'] as string;
        const result = await verifyCode(target, code, purpose, ipAddress);

        return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
        console.error('Verification confirm error:', error);
        return res.status(500).json({
            success: false,
            message: '인증 확인 중 오류가 발생했습니다.'
        });
    }
}
