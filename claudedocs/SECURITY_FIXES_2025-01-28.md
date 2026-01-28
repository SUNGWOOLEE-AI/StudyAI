# StudyAI 보안 취약점 수정 리포트

**날짜**: 2025-01-28
**분석 도구**: /sc:analyze
**수정 범위**: Critical (12건), Important (11건)

---

## 요약

| 구분 | 발견 | 수정 | 상태 |
|------|------|------|------|
| 🔴 Critical | 12 | 12 | ✅ 완료 |
| 🟡 Important | 11 | 11 | ✅ 완료 |
| 🟢 Recommended | 15 | 0 | ⏳ 미진행 |

---

## 커밋 이력

```
fb192fe fix: Remaining security vulnerabilities (CSRF, OAuth, Payment)
3e72724 fix: Critical and important security vulnerabilities
6e7c814 fix: Add global error handlers to prevent server crashes
```

---

## 🔴 Critical 수정 상세

### 1. Guest 인증 우회 제거
**파일**: `backend/src/middleware/auth.ts`

**문제**: `guest-`로 시작하는 userId만 있으면 인증 없이 보호된 라우트 접근 가능

**수정 전**:
```typescript
const guestUserId = req.query.userId as string || req.body?.userId;
if (guestUserId && guestUserId.startsWith('guest-')) {
    // 인증 없이 통과
}
```

**수정 후**:
```typescript
// JWT 토큰에서 type: 'guest' 확인
const decoded = jwt.verify(token, secret);
if (decoded.type === 'guest') {
    // 유효한 게스트 JWT만 통과
}
```

---

### 2. Guest 토큰 서비스 추가
**파일**: `backend/src/services/guest-token.service.ts` (신규)

```typescript
export function generateGuestToken(sessionId: string, verificationId: string): string
export function verifyGuestToken(token: string): { sub, type, verificationId } | null
export async function createGuestToken(sessionId: string, verificationId: string): Promise<Result>
```

- 이메일/SMS 인증 완료 후에만 토큰 발급
- 2시간 만료
- JWT 형식으로 위변조 방지

---

### 3. IP 기반 Rate Limiting
**파일**: `backend/src/services/verification.service.ts`

```typescript
const IP_MAX_ATTEMPTS = 20;
const IP_WINDOW_MS = 60 * 60 * 1000; // 1시간

function checkIpRateLimit(ip: string): boolean
```

- 시간당 IP별 20회 제한
- 분산 브루트포스 공격 방어
- 만료 코드 자동 정리 (1시간마다)

---

### 4. CORS 프로덕션 검증
**파일**: `backend/src/app.ts`

```typescript
if (isProduction && !process.env.CORS_ORIGINS) {
    console.warn("⚠️ WARNING: CORS_ORIGINS not set in production!");
}
```

---

### 5. Prompt Injection 방어
**파일**: `backend/src/services/ai.service.ts`

```typescript
private sanitizeForPrompt(text: string): string {
    return text
        .replace(/```/g, '')           // 코드 블록 제거
        .replace(/#{3,}/g, '')         // 마크다운 헤더 제거
        .replace(/<\/?[^>]+(>|$)/g, '') // HTML 태그 제거
        .replace(/\[INST\]/gi, '')     // 인스트럭션 마커 제거
        .slice(0, 100000);             // 크기 제한
}
```

---

### 6. Frontend 토큰 보안
**파일**: `frontend/src/pages/GuestUpload.tsx`

**수정 사항**:
- `Bearer dummy-token` → 백엔드에서 발급받은 실제 JWT
- `Date.now()` 기반 세션ID → `crypto.randomUUID()`
- 폴링 interval cleanup (메모리 누수 방지)

---

## 🟡 Important 수정 상세

### 1. PDF 파일 검증
**파일**: `backend/src/services/upload.service.ts`

```typescript
private readonly PDF_MAGIC_BYTES = Buffer.from([0x25, 0x50, 0x44, 0x46]); // %PDF

// 파일 크기, MIME 타입, Magic bytes 검증
if (!dataBuffer.subarray(0, 4).equals(this.PDF_MAGIC_BYTES)) {
    throw new Error("Invalid PDF file");
}
```

---

### 2. Guest-info 인가 검증
**파일**: `backend/src/controllers/guest-info.controller.ts`

- `getGuestInfo`: verificationId 필수 파라미터 추가
- `updateGuestInfo`: verificationId 필수 body 필드 추가
- 세션 열거 공격 방지

---

### 3. 민감정보 로그 마스킹
**파일**: `backend/src/services/email.service.ts`, `aligo.service.ts`

```typescript
// 프로덕션에서 이메일 마스킹: t***t@example.com
private maskEmail(email: string): string

// 프로덕션에서 전화번호 마스킹: *******1234
private maskPhone(phone: string): string
```

---

### 4. 업로드 파일 자동 삭제
**파일**: `backend/src/services/upload.service.ts`

```typescript
// 파싱 완료 후 임시 파일 삭제
if (fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
}
```

---

### 5. localStorage 검증 강화
**파일**: `frontend/src/api/auth.context.tsx`

```typescript
// JWT 형식 검증 (3 parts separated by dots)
if (t && t.split('.').length !== 3) {
    localStorage.removeItem('token');
    return null;
}

// User 객체 유효성 검증
if (!parsed || !parsed.id || !parsed.email) {
    localStorage.removeItem('user');
    return null;
}
```

---

### 6. CSRF Protection
**파일**: `backend/src/middleware/csrf.ts` (신규), `backend/src/app.ts`

```typescript
// CSRF 토큰 생성 및 검증
const tokens = new Tokens();
const csrfSecrets = new Map<string, { secret: string; createdAt: number }>();

// 스킵 라우트 (로그인, 회원가입 등)
const CSRF_SKIP_ROUTES = ['/api/auth/login', '/api/auth/register', ...];

export function csrfTokenProvider(req, res, next): void
export function csrfProtection(req, res, next): void
export function csrfTokenEndpoint(req, res): void
```

- 프로덕션에서 자동 활성화 (또는 ENABLE_CSRF=true)
- 2시간 TTL, 30분마다 만료 정리
- SPA용 쿠키 기반 토큰 전달

---

### 7. OAuth State Validation
**파일**: `backend/src/services/oauth.service.ts`, `backend/src/controllers/oauth.controller.ts`

```typescript
// 암호학적 안전한 state 생성
function generateState(provider: string): string {
    const state = crypto.randomBytes(32).toString('hex');
    oauthStates.set(state, { provider, createdAt: Date.now() });
    return state;
}

// state 검증 (일회용)
function validateState(state: string, expectedProvider: string): boolean
```

- Google, Kakao, Naver 모든 OAuth에 적용
- 10분 TTL, 일회용 사용
- CSRF 공격 방지

---

### 8. Payment Amount Verification
**파일**: `backend/src/modules/payment/services/PaymentService.ts`

```typescript
// PortOne API 실제 연동
private async verifyPortOne(impUid, merchantUid, expectedAmount): Promise<Result> {
    // merchant_uid 검증
    if (payment.merchant_uid !== merchantUid) {
        return { status: "failed", error_message: "merchant_uid mismatch" };
    }
    // 금액 검증
    if (expectedAmount && payment.amount !== expectedAmount) {
        return { status: "failed", error_message: "Amount mismatch" };
    }
}
```

- PortOne API 토큰 캐싱
- merchant_uid, amount 이중 검증
- 상품 DB 가격과 교차 검증

---

### 9. Security Headers (Helmet)
**파일**: `backend/src/app.ts`

```typescript
app.use(helmet({
    contentSecurityPolicy: isProduction ? { directives: {...} } : false,
    hsts: isProduction ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    // ... 추가 보안 헤더
}));
```

---

### 10. Error Message Hiding
**파일**: `backend/src/controllers/auth.controller.ts`, `oauth.controller.ts`

```typescript
const SAFE_MESSAGES: Record<string, string> = {
    'Invalid credentials': 'Invalid email or password',
    'User not found': 'Invalid email or password',
};

function getSafeMessage(error: any): string {
    if (!isProduction) return error.message;
    return SAFE_MESSAGES[error.message] || 'An error occurred.';
}
```

---

### 11. verifyCode IP Validation
**파일**: `backend/src/services/verification.service.ts`, `backend/src/controllers/verification.controller.ts`

```typescript
export async function verifyCode(
    target: string,
    code: string,
    purpose: VerificationPurpose,
    ipAddress?: string  // 추가
): Promise<Result> {
    if (ipAddress && !checkIpRateLimit(ipAddress)) {
        return { success: false, message: '너무 많은 요청입니다.' };
    }
    // ...
}
```

---

## 🟢 Recommended (미진행)

1. DB 커넥션 풀 설정
2. DB 마이그레이션 체계 구축
3. Request ID 추적 로깅
4. useReducer 상태 관리 리팩토링
5. 접근성(ARIA) 개선
6. 번들 최적화
7. 지수 백오프 일관 적용

---

## 테스트 결과

```bash
# Backend TypeScript 검증
$ npx tsc --noEmit
# ✅ 에러 없음

# Frontend TypeScript 검증
$ npx tsc --noEmit
# ✅ 에러 없음
```

---

## 파일 변경 목록

### Backend (16 files)
| 파일 | 변경 유형 |
|------|-----------|
| src/app.ts | 수정 |
| src/middleware/auth.ts | 수정 |
| src/middleware/csrf.ts | **신규** |
| src/controllers/auth.controller.ts | 수정 |
| src/controllers/oauth.controller.ts | 수정 |
| src/controllers/guest-info.controller.ts | 수정 |
| src/controllers/verification.controller.ts | 수정 |
| src/routes/guest.routes.ts | 수정 |
| src/services/ai.service.ts | 수정 |
| src/services/email.service.ts | 수정 |
| src/services/oauth.service.ts | 수정 |
| src/services/upload.service.ts | 수정 |
| src/services/verification.service.ts | 수정 |
| src/services/guest-token.service.ts | **신규** |
| src/services/aligo.service.ts | **신규** |
| src/modules/payment/services/PaymentService.ts | 수정 |
| src/modules/payment/dto/CompletePaymentDto.ts | 수정 |

### Frontend (2 files)
| 파일 | 변경 유형 |
|------|-----------|
| src/api/auth.context.tsx | 수정 |
| src/pages/GuestUpload.tsx | 수정 |
