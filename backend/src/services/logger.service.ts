import winston from 'winston';

const isProduction = process.env.NODE_ENV === 'production';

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

export default logger;
