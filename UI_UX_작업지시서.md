# StudyAI UI/UX 개선 작업 지시서

> **이 문서는 AI 또는 개발자가 순서대로 따라하면 UI/UX 개선 작업을 완료할 수 있도록 작성되었습니다.**

---

## 0. 시작 전 필수 확인

### 0.1 프로젝트 위치
```
D:\03.Dev\Projects\StudyAI\frontend\
```

### 0.2 현재 프로젝트 구조
```
frontend/src/
├── main.tsx                    # ✅ 진입점 (라우팅 구현됨)
├── App.tsx                     # ⚠️ 사용되지 않음 (삭제 대상)
├── theme.ts                    # 테마 설정
├── api/
│   ├── auth.context.tsx        # 인증 컨텍스트
│   └── client.ts               # API 클라이언트
├── components/
│   ├── ProtectedRoute.tsx      # 인증 라우트 가드
│   └── payment/
│       └── PaymentModal.tsx    # 결제 모달
├── config/
│   └── payment.ts              # 결제 설정
├── pages/
│   ├── Home.tsx                # 홈 페이지
│   ├── Login.tsx               # 로그인 페이지 ⚠️ alert() 사용
│   ├── Upload.tsx              # 업로드 페이지
│   ├── Report.tsx              # 리포트 페이지
│   ├── SampleReport.tsx        # 샘플 리포트
│   ├── GuestUpload.tsx         # 비회원 업로드
│   └── GuestReport.tsx         # 비회원 리포트
└── services/
    └── PaymentService.ts       # 결제 서비스
```

### 0.3 현재 설치된 패키지 (확인 완료)
```json
{
  "@mantine/core": "^8.3.10",
  "@mantine/charts": "^8.3.10",
  "@mantine/dropzone": "^8.3.10",
  "@mantine/form": "^8.3.10",
  "@mantine/hooks": "^8.3.10",
  "@tabler/icons-react": "^3.36.0",
  "react-router-dom": "^7.11.0"
}
```

### 0.4 ❌ 설치되지 않은 필수 패키지
```
@mantine/notifications  # 알림 시스템에 필요
```

---

## 1. [TASK-001] 의존성 설치

### 목표
Mantine Notifications 패키지 설치

### 작업 순서

**Step 1: 터미널에서 frontend 폴더로 이동**
```bash
cd D:\03.Dev\Projects\StudyAI\frontend
```

**Step 2: 패키지 설치**
```bash
npm install @mantine/notifications
```

**Step 3: 설치 확인**
```bash
npm list @mantine/notifications
```

### 완료 기준
- [ ] `npm list` 실행 시 `@mantine/notifications@8.x.x` 버전이 표시됨
- [ ] `package.json`의 dependencies에 `"@mantine/notifications"` 항목이 추가됨

---

## 2. [TASK-002] main.tsx에 Notifications Provider 추가

### 목표
알림 시스템을 앱 전체에서 사용할 수 있도록 설정

### 작업 대상 파일
```
D:\03.Dev\Projects\StudyAI\frontend\src\main.tsx
```

### 작업 순서

**Step 1: 파일 상단에 import 추가**

현재 코드 (Line 1-4):
```tsx
import "@mantine/core/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/dropzone/styles.css";
import { MantineProvider } from "@mantine/core";
```

수정 후:
```tsx
import "@mantine/core/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/notifications/styles.css";  // 추가
import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";  // 추가
```

**Step 2: MantineProvider 내부에 Notifications 컴포넌트 추가**

현재 코드 (Line 50-51):
```tsx
<MantineProvider theme={theme}>
  <AuthProvider>
```

수정 후:
```tsx
<MantineProvider theme={theme}>
  <Notifications position="top-right" autoClose={5000} />  {/* 추가 */}
  <AuthProvider>
```

### 완료 기준
- [ ] import 문 2개 추가됨
- [ ] `<Notifications />` 컴포넌트가 MantineProvider 바로 아래에 위치함
- [ ] 브라우저 콘솔에 에러 없음

### 검증 방법
```bash
npm run dev
```
브라우저에서 `http://localhost:5173` 접속 후 콘솔에 에러가 없으면 성공

---

## 3. [TASK-003] 공통 알림 훅 생성

### 목표
모든 페이지에서 일관된 방식으로 알림을 표시할 수 있는 훅 생성

### 작업: 새 파일 생성
```
D:\03.Dev\Projects\StudyAI\frontend\src\hooks\useNotification.ts
```

### 파일 내용 (전체 복사)
```typescript
import { notifications } from "@mantine/notifications";
import { IconCheck, IconX, IconInfoCircle, IconAlertTriangle } from "@tabler/icons-react";
import { createElement } from "react";

type NotificationType = "success" | "error" | "info" | "warning";

interface ShowNotificationOptions {
  title: string;
  message: string;
  type?: NotificationType;
  autoClose?: number | false;
}

const iconMap: Record<NotificationType, React.ReactNode> = {
  success: createElement(IconCheck, { size: 18 }),
  error: createElement(IconX, { size: 18 }),
  info: createElement(IconInfoCircle, { size: 18 }),
  warning: createElement(IconAlertTriangle, { size: 18 }),
};

const colorMap: Record<NotificationType, string> = {
  success: "green",
  error: "red",
  info: "blue",
  warning: "yellow",
};

export function useNotification() {
  const show = ({
    title,
    message,
    type = "info",
    autoClose = 5000,
  }: ShowNotificationOptions) => {
    notifications.show({
      title,
      message,
      color: colorMap[type],
      icon: iconMap[type],
      autoClose,
    });
  };

  return {
    success: (title: string, message: string) =>
      show({ title, message, type: "success" }),
    error: (title: string, message: string) =>
      show({ title, message, type: "error" }),
    info: (title: string, message: string) =>
      show({ title, message, type: "info" }),
    warning: (title: string, message: string) =>
      show({ title, message, type: "warning" }),
    show,
  };
}
```

### 완료 기준
- [ ] `src/hooks/` 폴더가 생성됨
- [ ] `useNotification.ts` 파일이 생성됨
- [ ] TypeScript 에러 없음

### 검증 방법
```bash
npm run build
```
빌드 에러가 없으면 성공

---

## 4. [TASK-004] Login.tsx의 alert() 제거

### 목표
구식 `alert()` 호출을 Mantine Notifications로 교체

### 작업 대상 파일
```
D:\03.Dev\Projects\StudyAI\frontend\src\pages\Login.tsx
```

### 작업 순서

**Step 1: 파일 상단에 import 추가**

추가할 import:
```tsx
import { useNotification } from "../hooks/useNotification";
```

**Step 2: 컴포넌트 내부에서 훅 호출**

`LoginPage` 함수 시작 부분에 추가:
```tsx
export function LoginPage() {
  const notification = useNotification();  // 추가
  const navigate = useNavigate();
  // ... 나머지 코드
```

**Step 3: alert() 호출 찾아서 교체**

검색할 패턴:
```tsx
alert('로그인 실패');
```

교체할 코드:
```tsx
notification.error("로그인 실패", "이메일 또는 비밀번호를 확인해주세요.");
```

**Step 4: 성공 시에도 알림 추가 (선택사항)**

로그인 성공 후 navigate 호출 전에 추가:
```tsx
notification.success("로그인 성공", "환영합니다!");
navigate('/upload');
```

### 완료 기준
- [ ] `alert()` 호출이 파일 내에 0개
- [ ] `useNotification` import가 추가됨
- [ ] 컴포넌트 내에서 `notification.error()` 또는 `notification.success()` 사용

### 검증 방법
1. 브라우저에서 `/login` 페이지 접속
2. 잘못된 이메일/비밀번호 입력
3. 제출 버튼 클릭
4. **기대 결과**: 브라우저 기본 alert 대신 우측 상단에 빨간색 알림 토스트 표시

---

## 5. [TASK-005] 공통 Header 컴포넌트 생성

### 목표
모든 페이지에서 사용할 네비게이션 헤더 생성

### 작업: 새 파일 생성
```
D:\03.Dev\Projects\StudyAI\frontend\src\components\layout\Header.tsx
```

### 파일 내용 (전체 복사)
```tsx
import { Group, Button, Title, Container, Anchor, Box } from "@mantine/core";
import { useNavigate, useLocation } from "react-router-dom";
import { IconUser, IconLogout } from "@tabler/icons-react";

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  // 현재 페이지 확인 함수
  const isActive = (path: string) => location.pathname === path;

  // 네비게이션 링크 스타일
  const getLinkStyle = (path: string) => ({
    fontWeight: isActive(path) ? 700 : 400,
    color: isActive(path) ? "var(--mantine-color-teal-6)" : "inherit",
    cursor: "pointer",
  });

  return (
    <Box
      component="header"
      style={{
        height: 60,
        borderBottom: "1px solid var(--mantine-color-gray-3)",
        backgroundColor: "white",
      }}
    >
      <Container size="xl" h="100%">
        <Group h="100%" justify="space-between">
          {/* 로고 */}
          <Anchor
            onClick={() => navigate("/")}
            underline="never"
            style={{ cursor: "pointer" }}
          >
            <Title order={3} c="teal">
              StudyAI
            </Title>
          </Anchor>

          {/* 네비게이션 메뉴 */}
          <Group gap="xl">
            <Anchor
              onClick={() => navigate("/")}
              underline="never"
              style={getLinkStyle("/")}
            >
              홈
            </Anchor>
            <Anchor
              onClick={() => navigate("/upload")}
              underline="never"
              style={getLinkStyle("/upload")}
            >
              분석하기
            </Anchor>
            <Anchor
              onClick={() => navigate("/guest-upload")}
              underline="never"
              style={getLinkStyle("/guest-upload")}
            >
              무료 체험
            </Anchor>
            <Anchor
              onClick={() => navigate("/sample-report")}
              underline="never"
              style={getLinkStyle("/sample-report")}
            >
              샘플 리포트
            </Anchor>
          </Group>

          {/* 인증 버튼 */}
          <Group gap="sm">
            <Button
              variant="subtle"
              leftSection={<IconUser size={16} />}
              onClick={() => navigate("/login")}
            >
              로그인
            </Button>
            <Button color="teal" onClick={() => navigate("/login")}>
              시작하기
            </Button>
          </Group>
        </Group>
      </Container>
    </Box>
  );
}
```

### 완료 기준
- [ ] `src/components/layout/` 폴더가 생성됨
- [ ] `Header.tsx` 파일이 생성됨
- [ ] TypeScript 에러 없음

---

## 6. [TASK-006] main.tsx에 Header 적용

### 목표
모든 페이지에 공통 Header가 표시되도록 설정

### 작업 대상 파일
```
D:\03.Dev\Projects\StudyAI\frontend\src\main.tsx
```

### 작업 순서

**Step 1: import 추가**

기존 import 섹션에 추가:
```tsx
import { Header } from "./components/layout/Header";
```

**Step 2: Header 컴포넌트 추가**

현재 BrowserRouter 내부 구조:
```tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<HomePage />} />
    {/* ... 나머지 라우트 */}
  </Routes>
</BrowserRouter>
```

수정 후:
```tsx
<BrowserRouter>
  <Header />  {/* 추가 */}
  <main style={{ paddingTop: 60 }}>  {/* 추가: Header 높이만큼 패딩 */}
    <Routes>
      <Route path="/" element={<HomePage />} />
      {/* ... 나머지 라우트 */}
    </Routes>
  </main>  {/* 추가 */}
</BrowserRouter>
```

### 완료 기준
- [ ] `<Header />` import가 추가됨
- [ ] `<Header />`가 `<Routes>` 위에 위치함
- [ ] `<main>` 태그로 Routes가 감싸짐
- [ ] 모든 페이지 상단에 Header가 표시됨

### 검증 방법
1. `npm run dev` 실행
2. 브라우저에서 각 페이지 방문:
   - `http://localhost:5173/` (홈)
   - `http://localhost:5173/login` (로그인)
   - `http://localhost:5173/sample-report` (샘플 리포트)
3. **기대 결과**: 모든 페이지 상단에 동일한 Header가 표시됨

---

## 7. [TASK-007] 미사용 App.tsx 정리

### 목표
사용되지 않는 파일 제거로 혼란 방지

### 작업 대상 파일
```
D:\03.Dev\Projects\StudyAI\frontend\src\App.tsx
```

### 작업 옵션

**옵션 A: 파일 삭제 (권장)**
```bash
rm D:\03.Dev\Projects\StudyAI\frontend\src\App.tsx
```

**옵션 B: 파일 이름 변경 (보수적)**
```bash
mv D:\03.Dev\Projects\StudyAI\frontend\src\App.tsx D:\03.Dev\Projects\StudyAI\frontend\src\App.tsx.backup
```

### 완료 기준
- [ ] `App.tsx` 파일이 삭제되거나 이름이 변경됨
- [ ] `npm run build` 시 에러 없음 (이 파일은 어디서도 import되지 않음)

---

## 8. [TASK-008] 디자인 토큰 파일 생성

### 목표
일관된 스타일 사용을 위한 상수 정의

### 작업: 새 파일 생성
```
D:\03.Dev\Projects\StudyAI\frontend\src\styles\tokens.ts
```

### 파일 내용 (전체 복사)
```typescript
/**
 * StudyAI 디자인 토큰
 * 모든 컴포넌트에서 일관된 스타일을 위해 이 상수들을 사용하세요.
 */

// 버튼 크기 - 사용 상황별
export const BUTTON_SIZES = {
  hero: "xl",      // 히어로 섹션의 메인 CTA
  primary: "lg",   // 일반 페이지의 주요 버튼
  secondary: "md", // 보조 버튼
  small: "sm",     // 인라인 또는 테이블 내 버튼
} as const;

// 색상 - 의미별
export const COLORS = {
  primary: "teal",     // 주요 브랜드 색상
  secondary: "cyan",   // 보조 브랜드 색상
  accent: "indigo",    // 강조 색상
  danger: "red",       // 위험/삭제
  warning: "yellow",   // 경고
  success: "green",    // 성공
  info: "blue",        // 정보
} as const;

// 간격 - 섹션별
export const SPACING = {
  pageY: 80,           // 페이지 상하 여백
  sectionGap: 60,      // 섹션 간 간격
  cardPadding: 24,     // 카드 내부 패딩
  elementGap: 16,      // 요소 간 간격
} as const;

// 컨테이너 크기
export const CONTAINER_SIZES = {
  narrow: "sm",        // 로그인, 설정 등 좁은 폼
  default: "md",       // 일반 콘텐츠
  wide: "lg",          // 대시보드, 리포트
  full: "xl",          // 전체 너비
} as const;
```

### 사용 예시
```tsx
import { BUTTON_SIZES, COLORS } from "../styles/tokens";

<Button size={BUTTON_SIZES.primary} color={COLORS.primary}>
  분석 시작
</Button>
```

### 완료 기준
- [ ] `src/styles/` 폴더가 생성됨
- [ ] `tokens.ts` 파일이 생성됨
- [ ] TypeScript 에러 없음

---

## 9. [TASK-009] Upload.tsx에 분석 취소 기능 추가

### 목표
사용자가 분석 진행 중 취소할 수 있도록 기능 추가

### 작업 대상 파일
```
D:\03.Dev\Projects\StudyAI\frontend\src\pages\Upload.tsx
```

### 작업 순서

**Step 1: 상태 추가**

기존 상태 선언 부분을 찾아서 추가:
```tsx
// 기존 상태들 아래에 추가
const [abortController, setAbortController] = useState<AbortController | null>(null);
```

**Step 2: 분석 시작 함수 수정**

분석을 시작하는 함수(handleAnalyze 또는 유사한 이름)를 찾아서 수정:

함수 시작 부분에 추가:
```tsx
const controller = new AbortController();
setAbortController(controller);
```

fetch 또는 axios 호출에 signal 추가:
```tsx
// fetch 사용 시
const response = await fetch(url, {
  signal: controller.signal,
  // ... 기타 옵션
});

// axios 사용 시
const response = await axios.post(url, data, {
  signal: controller.signal,
});
```

**Step 3: 취소 핸들러 함수 추가**

```tsx
const handleCancelAnalysis = () => {
  if (abortController) {
    abortController.abort();
    setAbortController(null);
    // 상태 초기화 (step 변수명은 실제 코드에 맞게 수정)
    setStep("idle"); // 또는 setAnalyzing(false) 등
    notification.warning("분석 취소", "분석이 취소되었습니다.");
  }
};
```

**Step 4: 취소 버튼 UI 추가**

분석 진행 중 표시되는 UI 부분을 찾아서 취소 버튼 추가:
```tsx
{/* 분석 중일 때 표시되는 영역에 추가 */}
<Group mt="md" justify="center">
  <Loader size="sm" />
  <Text>AI가 생기부를 분석하고 있습니다...</Text>
  <Button
    variant="outline"
    color="red"
    size="sm"
    onClick={handleCancelAnalysis}
  >
    취소
  </Button>
</Group>
```

### 완료 기준
- [ ] `abortController` 상태가 추가됨
- [ ] 분석 시작 시 AbortController가 생성됨
- [ ] API 호출에 signal이 전달됨
- [ ] 취소 버튼이 분석 중에 표시됨
- [ ] 취소 버튼 클릭 시 분석이 중단되고 알림 표시됨

### 검증 방법
1. 파일 업로드 후 분석 시작
2. 분석 진행 중 취소 버튼 클릭
3. **기대 결과**: 분석이 중단되고 "분석이 취소되었습니다" 알림 표시

---

## 10. [TASK-010] Home.tsx 용어 수정

### 목표
기술 용어를 사용자 친화적 표현으로 변경

### 작업 대상 파일
```
D:\03.Dev\Projects\StudyAI\frontend\src\pages\Home.tsx
```

### 변경 사항

| 찾을 텍스트 | 변경할 텍스트 |
|------------|--------------|
| `AI Admission Consultant` | `AI 입시 컨설턴트` |
| `다중 LLM 분석` | `AI 전문가 다각도 분석` |
| `GPT-4, Claude, Gemini 등 최신 AI 모델을 통해` | `최신 AI 기술을 활용하여` |

### 작업 순서

**Step 1: Badge 텍스트 수정**

현재:
```tsx
<Badge variant="filled" color="teal" size="lg" radius="sm">AI Admission Consultant</Badge>
```

수정 후:
```tsx
<Badge variant="filled" color="teal" size="lg" radius="sm">AI 입시 컨설턴트</Badge>
```

**Step 2: FEATURES 배열 수정**

현재:
```tsx
{
  icon: IconChartBar,
  title: '다중 LLM 분석',
  description: 'GPT-4, Claude, Gemini 등 최신 AI 모델을 통해 다각도 분석 리포트를 제공합니다.',
},
```

수정 후:
```tsx
{
  icon: IconChartBar,
  title: 'AI 전문가 다각도 분석',
  description: '최신 AI 기술을 활용하여 다각도 분석 리포트를 제공합니다.',
},
```

### 완료 기준
- [ ] 영어 텍스트가 한글로 변경됨
- [ ] 기술 용어(LLM, GPT-4 등)가 제거됨
- [ ] 홈페이지에서 변경된 텍스트 확인

---

## 전체 작업 체크리스트

### Phase 1: 기반 작업 (필수)
- [ ] **TASK-001**: @mantine/notifications 패키지 설치
- [ ] **TASK-002**: main.tsx에 Notifications Provider 추가
- [ ] **TASK-003**: useNotification 훅 생성

### Phase 2: 핵심 개선 (필수)
- [ ] **TASK-004**: Login.tsx의 alert() 제거
- [ ] **TASK-005**: Header 컴포넌트 생성
- [ ] **TASK-006**: main.tsx에 Header 적용
- [ ] **TASK-007**: 미사용 App.tsx 정리

### Phase 3: 품질 개선 (권장)
- [ ] **TASK-008**: 디자인 토큰 파일 생성
- [ ] **TASK-009**: Upload.tsx에 취소 기능 추가
- [ ] **TASK-010**: Home.tsx 용어 수정

---

## 최종 검증

모든 작업 완료 후 다음을 확인:

```bash
# 1. 빌드 테스트
npm run build

# 2. 린트 테스트
npm run lint

# 3. 개발 서버 실행
npm run dev
```

### 브라우저에서 확인할 항목

| 페이지 | 확인 사항 |
|--------|----------|
| `/` (홈) | Header 표시, 한글 텍스트 확인 |
| `/login` | 로그인 실패 시 토스트 알림 표시 (alert 아님) |
| `/upload` | 분석 중 취소 버튼 표시 |
| `/sample-report` | Header 표시, 페이지 정상 로드 |

### 성공 기준
- [ ] 모든 페이지에서 Header가 표시됨
- [ ] alert() 팝업이 어디서도 나타나지 않음
- [ ] 콘솔에 에러 없음
- [ ] 빌드 성공

---

## 문제 해결 가이드

### Q1: `Cannot find module '../hooks/useNotification'` 에러
**원인**: hooks 폴더나 파일이 생성되지 않음
**해결**: TASK-003을 다시 수행하여 파일 생성 확인

### Q2: Header가 페이지와 겹침
**원인**: main.tsx에서 paddingTop이 적용되지 않음
**해결**: TASK-006의 `<main style={{ paddingTop: 60 }}>` 확인

### Q3: 알림이 표시되지 않음
**원인**: Notifications Provider가 추가되지 않음
**해결**: TASK-002의 `<Notifications />` 컴포넌트 추가 확인

### Q4: TypeScript 에러 발생
**원인**: import 경로 오타 또는 타입 정의 누락
**해결**: 파일 경로의 대소문자, 확장자 확인

---

*작성일: 2026-01-20*
*버전: 1.0*
*대상 프로젝트: StudyAI Frontend*
