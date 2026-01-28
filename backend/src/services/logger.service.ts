import winston from 'winston';
import { aligoService } from './aligo.service';

const isProduction = process.env.NODE_ENV === 'production';
const ADMIN_PHONE = process.env.ADMIN_PHONE || '';

// Rate limiting for SMS alerts (prevent spam)
let lastAlertTime = 0;
const ALERT_COOLDOWN = 60 * 1000; // 1분 쿨다운
const alertQueue: string[] = [];
let isProcessingQueue = false;

// Custom format for development - human readable
const devFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
        return `${timestamp} ${level}: ${message}${metaStr}`;
    })
);

// Custom format for production - structured JSON
const prodFormat = winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
);

// Create logger instance
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),
    format: isProduction ? prodFormat : devFormat,
    defaultMeta: { service: 'studyai-backend' },
    transports: [
        new winston.transports.Console({
            silent: process.env.NODE_ENV === 'test', // Silent during tests
        }),
    ],
});

// Add file transport in production
if (isProduction) {
    logger.add(new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        maxsize: 5242880, // 5MB
        maxFiles: 5,
    }));
    logger.add(new winston.transports.File({
        filename: 'logs/combined.log',
        maxsize: 5242880, // 5MB
        maxFiles: 5,
    }));
}

// Helper functions for common logging patterns
export const logRequest = (method: string, path: string, userId?: string) => {
    logger.info('Request received', { method, path, userId });
};

export const logResponse = (method: string, path: string, statusCode: number, duration: number) => {
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
    logger.log(level, 'Response sent', { method, path, statusCode, duration });
};

export const logError = (error: Error | unknown, context?: Record<string, unknown>) => {
    if (error instanceof Error) {
        logger.error(error.message, { stack: error.stack, ...context });
    } else {
        logger.error('Unknown error', { error, ...context });
    }
};

export const logSecurity = (event: string, details: Record<string, unknown>) => {
    logger.warn(`[Security] ${event}`, details);
};

export const logDatabase = (operation: string, details?: Record<string, unknown>) => {
    logger.debug(`[Database] ${operation}`, details);
};

export const logRedis = (operation: string, details?: Record<string, unknown>) => {
    logger.debug(`[Redis] ${operation}`, details);
};

export const logAI = (operation: string, details?: Record<string, unknown>) => {
    logger.info(`[AI] ${operation}`, details);
};

export const logPayment = (operation: string, details?: Record<string, unknown>) => {
    logger.info(`[Payment] ${operation}`, details);
};

// SMS 알림 전송 (rate limiting 적용)
async function sendErrorAlert(message: string): Promise<void> {
    if (!ADMIN_PHONE) {
        return; // 관리자 번호 미설정
    }

    alertQueue.push(message);

    if (isProcessingQueue) return;
    isProcessingQueue = true;

    while (alertQueue.length > 0) {
        const now = Date.now();
        const timeSinceLastAlert = now - lastAlertTime;

        if (timeSinceLastAlert < ALERT_COOLDOWN) {
            // 쿨다운 중이면 대기
            await new Promise(resolve => setTimeout(resolve, ALERT_COOLDOWN - timeSinceLastAlert));
        }

        // 큐에 쌓인 메시지 합쳐서 전송 (최대 3개)
        const messages = alertQueue.splice(0, 3);
        const combinedMessage = messages.length > 1
            ? `[StudyAI 에러 ${messages.length}건]\n${messages.map((m, i) => `${i + 1}. ${m}`).join('\n').slice(0, 80)}`
            : `[StudyAI 에러]\n${messages[0].slice(0, 80)}`;

        try {
            await aligoService.sendSms(ADMIN_PHONE, combinedMessage);
            lastAlertTime = Date.now();
        } catch (e) {
            // SMS 실패해도 서버는 계속 동작
            console.error('[Alert] SMS 전송 실패:', e);
        }
    }

    isProcessingQueue = false;
}

// 에러 로깅 + SMS 알림
export const logErrorWithAlert = (error: Error | unknown, context?: Record<string, unknown>) => {
    // 기본 로깅
    logError(error, context);

    // SMS 알림 전송
    const errorMsg = error instanceof Error ? error.message : String(error);
    const contextStr = context ? ` (${Object.keys(context).join(', ')})` : '';
    sendErrorAlert(`${errorMsg}${contextStr}`);
};

// 서버 크래시 위험 에러 (즉시 알림)
export const logCriticalError = (error: Error | unknown, context?: Record<string, unknown>) => {
    logger.error('🚨 CRITICAL ERROR', {
        error: error instanceof Error ? error.message : error,
        stack: error instanceof Error ? error.stack : undefined,
        ...context
    });

    // 즉시 알림 (쿨다운 무시)
    if (ADMIN_PHONE) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        aligoService.sendSms(ADMIN_PHONE, `🚨 [StudyAI 긴급]\n${errorMsg.slice(0, 70)}`);
    }
};

export default logger;
