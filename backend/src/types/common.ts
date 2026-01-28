/**
 * Common type definitions for StudyAI backend
 */

// Error handling
export interface AppError extends Error {
    status?: number;
    code?: string;
}

export function isAppError(error: unknown): error is AppError {
    return error instanceof Error;
}

export function getErrorMessage(error: unknown): string {
    if (isAppError(error)) {
        return error.message;
    }
    if (typeof error === 'string') {
        return error;
    }
    return 'An unknown error occurred';
}

export function getErrorStatus(error: unknown): number {
    if (isAppError(error) && error.status) {
        return error.status;
    }
    return 500;
}

// API Response types
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

// Analysis related types
export interface AnalysisJobData {
    jobId: string;
    userId: string;
    text: string;
    prompt: string;
    createdAt: Date;
    status: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface AnalysisResult {
    success: boolean;
    result?: string;
    error?: string;
    provider?: string;
    model?: string;
    processingTime?: number;
}

export interface SectionAnalysis {
    section: string;
    prompt: string;
    result: string | null;
    error?: string;
}

export interface FinalAnalysisResult {
    recordId: string;
    analysisId: string;
    results: SectionAnalysis[];
    summary?: string;
    createdAt: Date;
}

// Student record types
export interface StudentRecordData {
    studentName?: string;
    schoolName?: string;
    rawText: string;
    parsedSections?: Record<string, string>;
}

// OAuth types
export interface OAuthState {
    provider: string;
    createdAt: number;
}

// Payment types
export interface PaymentVerificationResult {
    status: string;
    amount: number;
    paid_at?: number;
    receipt_url?: string;
    error_message?: string;
}

// JWT Payload types
export interface JwtPayload {
    sub: string;
    email?: string;
    role?: string;
    type?: 'user' | 'guest';
    verificationId?: string;
    iat?: number;
    exp?: number;
}

export interface GuestJwtPayload extends JwtPayload {
    type: 'guest';
    verificationId: string;
}

// Consent types
export interface ConsentInput {
    type: string;
    agreed: boolean;
    version?: string;
}
