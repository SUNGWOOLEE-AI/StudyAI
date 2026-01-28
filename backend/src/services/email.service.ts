import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

// 이메일 발송 서비스
class EmailService {
    private transporter: Transporter | null = null;
    private isDevelopment: boolean;

    constructor() {
        this.isDevelopment = process.env.NODE_ENV !== 'production';
        this.initialize();
    }

    // Mask email for logging (hide middle part)
    private maskEmail(email: string): string {
        const [local, domain] = email.split('@');
        if (!domain) return '***';
        const maskedLocal = local.length > 2
            ? local[0] + '*'.repeat(local.length - 2) + local[local.length - 1]
            : '**';
        return `${maskedLocal}@${domain}`;
    }

    private initialize() {
        const smtpHost = process.env.SMTP_HOST;
        const smtpUser = process.env.SMTP_USER;
        const smtpPass = process.env.SMTP_PASS;

        // SMTP 설정이 없으면 개발 모드로 동작
        if (!smtpHost || !smtpUser || !smtpPass) {
            console.log('[EmailService] SMTP 설정 없음 - 콘솔 출력 모드');
            return;
        }

        try {
            this.transporter = nodemailer.createTransport({
                host: smtpHost,
                port: parseInt(process.env.SMTP_PORT || '587'),
                secure: process.env.SMTP_SECURE === 'true',
                auth: {
                    user: smtpUser,
                    pass: smtpPass,
                },
            });

            console.log('[EmailService] SMTP 연결 설정 완료');
        } catch (error) {
            console.error('[EmailService] SMTP 설정 실패:', error);
        }
    }

    async sendVerificationCode(email: string, code: string): Promise<boolean> {
        const subject = '[StudyAI] 인증번호 안내';
        const html = `
            <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #00b5ad 0%, #21b5a6 100%); padding: 30px; border-radius: 10px 10px 0 0;">
                    <h1 style="color: white; margin: 0; font-size: 24px;">StudyAI 인증번호</h1>
                </div>
                <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0; border-top: none;">
                    <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                        안녕하세요! StudyAI 서비스 이용을 위한 인증번호입니다.
                    </p>
                    <div style="background: white; padding: 20px; border-radius: 8px; text-align: center; border: 2px solid #00b5ad;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #00b5ad;">${code}</span>
                    </div>
                    <p style="font-size: 14px; color: #666; margin-top: 20px;">
                        * 인증번호는 <strong>5분간</strong> 유효합니다.<br>
                        * 본인이 요청하지 않은 경우, 이 메일을 무시해주세요.
                    </p>
                </div>
                <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
                    &copy; 2026 StudyAI. All rights reserved.
                </div>
            </div>
        `;

        return this.send(email, subject, html);
    }

    async send(to: string, subject: string, html: string): Promise<boolean> {
        // SMTP 설정이 없으면 콘솔 출력
        if (!this.transporter) {
            console.log(`\n${'='.repeat(50)}`);
            console.log(`[EMAIL 발송 - 개발 모드]`);
            console.log(`To: ${to}`);
            console.log(`Subject: ${subject}`);
            console.log(`${'='.repeat(50)}\n`);
            // 개발 모드에서는 항상 성공으로 처리
            return true;
        }

        try {
            const fromName = process.env.EMAIL_FROM_NAME || 'StudyAI';
            const fromAddress = process.env.EMAIL_FROM_ADDRESS || process.env.SMTP_USER;

            await this.transporter.sendMail({
                from: `"${fromName}" <${fromAddress}>`,
                to,
                subject,
                html,
            });

            console.log(`[EmailService] 이메일 발송 성공: ${this.isDevelopment ? to : this.maskEmail(to)}`);
            return true;
        } catch (error) {
            console.error(`[EmailService] 이메일 발송 실패:`, error);
            return false;
        }
    }
}

export const emailService = new EmailService();
