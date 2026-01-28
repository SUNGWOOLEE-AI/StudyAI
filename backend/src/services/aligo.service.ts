// 알리고 SMS 서비스 (나중에 API 키 설정 후 활성화)
// 문서: https://smartsms.aligo.in/admin/api/spec.html

// Note: logger를 직접 import하면 순환 참조 발생 가능
// 따라서 console.log 유지 (logger가 aligoService를 사용하므로)

interface AligoConfig {
    apiKey: string;
    userId: string;
    sender: string;
}

interface AligoResponse {
    result_code: string;
    message: string;
    msg_id?: string;
    success_cnt?: number;
    error_cnt?: number;
}

class AligoService {
    private config: AligoConfig | null = null;
    private baseUrl = 'https://apis.aligo.in';
    private isDevelopment = process.env.NODE_ENV !== 'production';

    constructor() {
        this.initialize();
    }

    // Mask phone number for production logging (show only last 4 digits)
    private maskPhone(phone: string): string {
        const digits = phone.replace(/\D/g, '');
        if (digits.length < 4) return '****';
        return '*'.repeat(digits.length - 4) + digits.slice(-4);
    }

    private initialize() {
        const apiKey = process.env.ALIGO_API_KEY;
        const userId = process.env.ALIGO_USER_ID;
        const sender = process.env.ALIGO_SENDER;

        if (!apiKey || !userId || !sender) {
            console.log('[AligoService] API 설정 없음 - 콘솔 출력 모드');
            return;
        }

        this.config = { apiKey, userId, sender };
        console.log('[AligoService] 알리고 SMS 설정 완료');
    }

    async sendSms(receiver: string, message: string): Promise<boolean> {
        // 설정이 없으면 콘솔 출력 (개발 모드)
        if (!this.config) {
            console.log(`\n${'='.repeat(50)}`);
            console.log(`[SMS 발송 - 개발 모드 (알리고 미설정)]`);
            console.log(`To: ${receiver}`);
            console.log(`Message: ${message}`);
            console.log(`${'='.repeat(50)}\n`);
            return true;
        }

        try {
            const formData = new URLSearchParams();
            formData.append('key', this.config.apiKey);
            formData.append('user_id', this.config.userId);
            formData.append('sender', this.config.sender);
            formData.append('receiver', receiver.replace(/-/g, '')); // 하이픈 제거
            formData.append('msg', message);
            formData.append('msg_type', 'SMS');

            const response = await fetch(`${this.baseUrl}/send/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData.toString(),
            });

            const result: AligoResponse = await response.json();

            if (result.result_code === '1') {
                console.log(`[AligoService] SMS 발송 성공: ${this.isDevelopment ? receiver : this.maskPhone(receiver)}`);
                return true;
            } else {
                console.error(`[AligoService] SMS 발송 실패: ${result.message}`);
                return false;
            }
        } catch (error) {
            console.error('[AligoService] SMS 발송 오류:', error);
            return false;
        }
    }

    async sendVerificationCode(phone: string, code: string): Promise<boolean> {
        const message = `[입시X] 인증번호: ${code}\n5분간 유효합니다.`;
        return this.sendSms(phone, message);
    }

    // 잔여 발송 건수 확인
    async getRemainCount(): Promise<number | null> {
        if (!this.config) {
            return null;
        }

        try {
            const formData = new URLSearchParams();
            formData.append('key', this.config.apiKey);
            formData.append('user_id', this.config.userId);

            const response = await fetch(`${this.baseUrl}/remain/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData.toString(),
            });

            const result = await response.json();

            if (result.result_code === '1') {
                return parseInt(result.SMS_CNT || '0');
            }
            return null;
        } catch (error) {
            console.error('[AligoService] 잔여 건수 조회 오류:', error);
            return null;
        }
    }

    isConfigured(): boolean {
        return this.config !== null;
    }
}

export const aligoService = new AligoService();
