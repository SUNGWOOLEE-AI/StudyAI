# StudyAI UI/UX 개선안 리포트

**분석일**: 2026-01-20
**분석 도구**: Sequential Thinking MCP + Nielsen 10가지 휴리스틱 원칙
**분석 대상**: `frontend/src/` 내 주요 페이지 컴포넌트

---

## 1. 프로젝트 현황 요약

| 항목 | 내용 |
|------|------|
| **기술 스택** | React 19 + TypeScript + Mantine UI v8 |
| **라우팅** | React Router v7 |
| **차트** | Recharts |
| **결제** | PortOne |
| **분석 파일** | App.tsx, Home.tsx, Login.tsx, Upload.tsx, Report.tsx, SampleReport.tsx |

---

## 2. Nielsen 10가지 휴리스틱 평가 결과

### 2.1 시스템 상태의 가시성 (Visibility of System Status)

| 평가 | 점수 |
|:----:|:----:|
| ⚠️ 보통 | 6/10 |

**강점**:
- Upload.tsx: Timeline 컴포넌트로 3단계 진행 상태 명확히 표시
- Progress bar로 진행률 실시간 표시
- Report.tsx: 로딩 상태 표시

**문제점**:
- ❌ App.tsx가 결제 테스트 페이지만 표시 (라우팅 미연결)
- ❌ Login.tsx: 로그인 처리 중 로딩 상태 표시 없음
- ❌ Home.tsx 버튼 클릭 후 피드백 없음

---

### 2.2 시스템과 실세계의 일치 (Match Between System and the Real World)

| 평가 | 점수 |
|:----:|:----:|
| ⚠️ 보통 | 7/10 |

**강점**:
- "생기부 분석", "입시 리포트" 등 사용자 친숙한 교육 도메인 용어 사용
- "학업역량", "진로역량", "공동체역량" 등 입시 실제 용어 활용

**문제점**:
- ❌ "AI Admission Consultant" 영어 뱃지 - 타겟 사용자에게 낯선 표현
- ❌ "다중 LLM 분석", "GPT-4, Claude, Gemini" - 기술적 용어 과다 노출
- ❌ "ERROR_BOUNDARY" 기술적 에러 메시지 그대로 노출 가능성

---

### 2.3 사용자 제어와 자유 (User Control and Freedom)

| 평가 | 점수 |
|:----:|:----:|
| ❌ 미흡 | 4/10 |

**강점**:
- Report.tsx: PDF 다운로드 기능
- Upload.tsx: 파일 재선택 가능

**문제점**:
- ❌ **분석 진행 중 취소 기능 없음** (Critical)
- ❌ 뒤로가기 또는 단계별 되돌아가기 기능 미구현
- ❌ Login.tsx: 비밀번호 찾기, 회원가입 링크 없음

---

### 2.4 일관성과 표준 (Consistency and Standards)

| 평가 | 점수 |
|:----:|:----:|
| ❌ 미흡 | 5/10 |

**강점**:
- Mantine UI 사용으로 기본적인 디자인 시스템 일관성
- 색상 테마: teal/cyan 일관 사용

**문제점**:
- ❌ App.tsx와 Home.tsx가 완전히 다른 레이아웃
- ❌ 버튼 스타일 불일치 (xl/lg/기본값 혼용)
- ❌ 에러 처리 방식 불일치:
  - Login.tsx: `alert()` (구식)
  - Report.tsx: `Notification` 컴포넌트
  - Upload.tsx: 인라인 Text
- ❌ 제목 스타일 불일치 (rem(52) vs order={1})

---

### 2.5 오류 예방 (Error Prevention)

| 평가 | 점수 |
|:----:|:----:|
| ⚠️ 보통 | 6/10 |

**강점**:
- Upload.tsx: PDF 파일만 허용
- Login.tsx: Mantine form validation

**문제점**:
- ❌ **파일 크기 제한 없음** - 대용량 파일 업로드 시 문제
- ❌ 비밀번호 강도 검증 없음
- ❌ mock 데이터 fallback 시 사용자에게 미고지

---

### 2.6 기억보다 인식 (Recognition Rather Than Recall)

| 평가 | 점수 |
|:----:|:----:|
| ❌ 미흡 | 4/10 |

**강점**:
- FEATURES 배열로 서비스 특징 시각적 나열
- Timeline으로 현재 단계 표시
- 탭으로 섹션 구분

**문제점**:
- ❌ **네비게이션 메뉴/헤더 없음** (Critical)
- ❌ 이전 분석 리포트 목록 기능 없음
- ❌ 사이드바/브레드크럼 없음

---

### 2.7 사용의 유연성과 효율성 (Flexibility and Efficiency of Use)

| 평가 | 점수 |
|:----:|:----:|
| ⚠️ 보통 | 5/10 |

**강점**:
- "비회원 무료 체험" 옵션 제공
- 드래그앤드롭 + 클릭 업로드 두 가지 방식

**문제점**:
- ❌ 키보드 단축키 없음
- ❌ 파워유저용 고급 옵션 없음
- ❌ 분석 옵션 커스터마이징 불가
- ❌ "최근 분석" 기능 없음

---

### 2.8 미적이고 최소주의적 디자인 (Aesthetic and Minimalist Design)

| 평가 | 점수 |
|:----:|:----:|
| ⚠️ 보통 | 6/10 |

**강점**:
- Hero 섹션 깔끔한 그라데이션 배경
- Mantine 기본 스타일로 깔끔함

**문제점**:
- ❌ Report.tsx 426줄 - 정보 과부하 가능성
- ❌ PaymentModal이 Hero 섹션에 노출 (테스트용)
- ❌ 인라인 스타일 과다 사용

---

### 2.9 오류 인식, 진단, 복구 지원 (Help Users Recognize, Diagnose, and Recover from Errors)

| 평가 | 점수 |
|:----:|:----:|
| ❌ 미흡 | 4/10 |

**강점**:
- ErrorBoundary 컴포넌트로 에러 캐치
- 폼 유효성 검사 에러 표시

**문제점**:
- ❌ **Login.tsx: `alert()` 사용** (Critical)
- ❌ "분석 실패" 메시지만 표시, 원인/해결책 없음
- ❌ ErrorBoundary가 복구 방법 안내 없음
- ❌ 네트워크/서버/데이터 에러 구분 없음

---

### 2.10 도움말과 문서 (Help and Documentation)

| 평가 | 점수 |
|:----:|:----:|
| ❌ 미흡 | 2/10 |

**문제점**:
- ❌ 도움말 페이지 없음
- ❌ FAQ 섹션 없음
- ❌ 튜토리얼/온보딩 플로우 없음
- ❌ 생기부 업로드 가이드 없음
- ❌ 리포트 해석 가이드 없음
- ❌ 문의하기/고객센터 연결 없음

---

## 3. 종합 점수

```
┌────────────────────────────────────────────────────────────┐
│          Nielsen 휴리스틱 평가 종합 점수                    │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  시스템 상태 가시성        ██████░░░░  6/10                │
│  실세계 일치              ███████░░░  7/10                │
│  사용자 제어/자유         ████░░░░░░  4/10  ❌ Critical   │
│  일관성/표준             █████░░░░░  5/10                │
│  오류 예방               ██████░░░░  6/10                │
│  기억보다 인식           ████░░░░░░  4/10  ❌ Critical   │
│  유연성/효율성           █████░░░░░  5/10                │
│  미적 최소주의           ██████░░░░  6/10                │
│  오류 복구 지원          ████░░░░░░  4/10  ❌ Critical   │
│  도움말/문서             ██░░░░░░░░  2/10  ❌ Critical   │
│                                                            │
│  ─────────────────────────────────────────────────────    │
│  종합 평균                ████▌░░░░░  4.9/10              │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

---

## 4. 심각도별 문제 분류

### 🔴 Critical (즉시 수정 필요)

| # | 문제 | 위치 | 영향 |
|:-:|------|------|------|
| 1 | App.tsx 라우팅 미연결 | App.tsx | 서비스 자체 불가 |
| 2 | 네비게이션/헤더 부재 | 전체 | 사이트 탐색 불가 |
| 3 | alert() 에러 처리 | Login.tsx | UX 심각 저하 |
| 4 | 분석 취소 기능 없음 | Upload.tsx | 사용자 제어권 박탈 |

### 🟡 Major (조속히 수정 필요)

| # | 문제 | 위치 | 영향 |
|:-:|------|------|------|
| 5 | 에러 처리 방식 불일치 | 전체 | 일관성 저하 |
| 6 | 버튼/폼 스타일 불일치 | 전체 | 브랜드 신뢰도 저하 |
| 7 | 기술 용어 과다 노출 | Home.tsx | 타겟 사용자 이탈 |
| 8 | 파일 크기 제한 없음 | Upload.tsx | 서버 과부하 위험 |
| 9 | 회원가입/비밀번호 찾기 없음 | Login.tsx | 사용자 유입 장애 |

### 🟢 Minor (개선 권장)

| # | 문제 | 위치 | 영향 |
|:-:|------|------|------|
| 10 | 도움말/FAQ 부재 | 전체 | 사용자 자가해결 불가 |
| 11 | 키보드 단축키 미지원 | 전체 | 파워유저 불편 |
| 12 | 분석 기록 기능 없음 | 전체 | 재방문 가치 저하 |
| 13 | 온보딩 튜토리얼 없음 | 전체 | 첫 사용자 혼란 |

---

## 5. 개선안 상세

### 5.1 [P0] App.tsx 라우팅 + AppShell 구현

**현재 코드**:
```tsx
function App() {
  return (
    <MantineProvider>
      <Container size="sm" py="xl">
        <Stack>
          <Title>StudyAI Beta</Title>
          <PaymentModal />  {/* 테스트용 */}
        </Stack>
      </Container>
    </MantineProvider>
  );
}
```

**개선안**:
```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from '@mantine/core';
import { Header } from './components/layout/Header';
import { HomePage, LoginPage, UploadPage, ReportPage } from './pages';

function App() {
  return (
    <MantineProvider>
      <BrowserRouter>
        <AppShell
          header={{ height: 60 }}
          padding="md"
        >
          <AppShell.Header>
            <Header />
          </AppShell.Header>
          <AppShell.Main>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/upload" element={<UploadPage />} />
              <Route path="/guest-upload" element={<GuestUploadPage />} />
              <Route path="/report/:id" element={<ReportPage />} />
              <Route path="/sample-report" element={<SampleReportPage />} />
            </Routes>
          </AppShell.Main>
        </AppShell>
      </BrowserRouter>
    </MantineProvider>
  );
}
```

---

### 5.2 [P0] 공통 Header 컴포넌트 생성

**신규 파일**: `components/layout/Header.tsx`

```tsx
import { Group, Button, Title, Container, Anchor } from '@mantine/core';
import { useNavigate, useLocation } from 'react-router-dom';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <Container h="100%" size="xl">
      <Group h="100%" justify="space-between">
        <Anchor onClick={() => navigate('/')} underline="never">
          <Title order={3} c="teal">StudyAI</Title>
        </Anchor>

        <Group gap="md">
          <Anchor
            onClick={() => navigate('/')}
            fw={isActive('/') ? 700 : 400}
          >
            홈
          </Anchor>
          <Anchor
            onClick={() => navigate('/upload')}
            fw={isActive('/upload') ? 700 : 400}
          >
            분석하기
          </Anchor>
          <Anchor
            onClick={() => navigate('/sample-report')}
            fw={isActive('/sample-report') ? 700 : 400}
          >
            샘플 리포트
          </Anchor>
        </Group>

        <Group>
          <Button variant="subtle" onClick={() => navigate('/login')}>
            로그인
          </Button>
          <Button color="teal" onClick={() => navigate('/signup')}>
            회원가입
          </Button>
        </Group>
      </Group>
    </Container>
  );
}
```

---

### 5.3 [P0] Login.tsx 에러 처리 개선

**현재 코드**:
```tsx
} catch (err) {
  alert('로그인 실패');
}
```

**개선안**:
```tsx
import { notifications } from '@mantine/notifications';
import { IconX } from '@tabler/icons-react';

// 에러 처리
} catch (err) {
  notifications.show({
    title: '로그인 실패',
    message: err instanceof Error ? err.message : '이메일 또는 비밀번호를 확인해주세요.',
    color: 'red',
    icon: <IconX size={16} />,
    autoClose: 5000,
  });
}
```

---

### 5.4 [P1] 통합 에러/알림 훅 생성

**신규 파일**: `hooks/useNotification.ts`

```tsx
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX, IconInfoCircle, IconAlertTriangle } from '@tabler/icons-react';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface NotificationOptions {
  title: string;
  message: string;
  type?: NotificationType;
  autoClose?: number;
}

const iconMap = {
  success: <IconCheck size={16} />,
  error: <IconX size={16} />,
  info: <IconInfoCircle size={16} />,
  warning: <IconAlertTriangle size={16} />,
};

const colorMap = {
  success: 'green',
  error: 'red',
  info: 'blue',
  warning: 'yellow',
};

export function useNotification() {
  const show = ({ title, message, type = 'info', autoClose = 5000 }: NotificationOptions) => {
    notifications.show({
      title,
      message,
      color: colorMap[type],
      icon: iconMap[type],
      autoClose,
    });
  };

  return {
    success: (title: string, message: string) => show({ title, message, type: 'success' }),
    error: (title: string, message: string) => show({ title, message, type: 'error' }),
    info: (title: string, message: string) => show({ title, message, type: 'info' }),
    warning: (title: string, message: string) => show({ title, message, type: 'warning' }),
  };
}
```

---

### 5.5 [P1] 디자인 토큰 통일

**신규 파일**: `theme/tokens.ts`

```tsx
export const BUTTON_SIZES = {
  hero: 'xl',
  primary: 'lg',
  secondary: 'md',
  small: 'sm',
} as const;

export const COLORS = {
  primary: 'teal',
  secondary: 'cyan',
  accent: 'indigo',
  danger: 'red',
  warning: 'yellow',
  success: 'green',
} as const;

export const SPACING = {
  section: 80,
  card: 24,
  element: 16,
} as const;

export const TYPOGRAPHY = {
  heroTitle: { size: 'h1', fw: 900 },
  pageTitle: { order: 1, fw: 800 },
  sectionTitle: { order: 2, fw: 700 },
  cardTitle: { fw: 700, fz: 'lg' },
} as const;
```

---

### 5.6 [P1] Upload.tsx 취소 기능 추가

```tsx
// 상태 추가
const [abortController, setAbortController] = useState<AbortController | null>(null);

// 분석 시작 시
const handleAnalyze = async () => {
  const controller = new AbortController();
  setAbortController(controller);

  try {
    // API 호출 시 signal 전달
    const response = await fetch('/api/analyze', {
      signal: controller.signal,
      // ...
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      notification.warning('분석 취소', '분석이 취소되었습니다.');
      return;
    }
    // 다른 에러 처리
  }
};

// 취소 핸들러
const handleCancel = () => {
  if (abortController) {
    abortController.abort();
    setStep('idle');
    setAbortController(null);
  }
};

// UI에 취소 버튼 추가
{step === 'analyzing' && (
  <Group mt="md">
    <Loader size="sm" />
    <Text>분석 중입니다...</Text>
    <Button
      variant="outline"
      color="red"
      size="sm"
      onClick={handleCancel}
    >
      취소
    </Button>
  </Group>
)}
```

---

### 5.7 [P1] 파일 업로드 유효성 검사 강화

```tsx
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['application/pdf'];

const validateFile = (file: File): string | null => {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'PDF 파일만 업로드할 수 있습니다.';
  }

  if (file.size > MAX_FILE_SIZE) {
    return `파일 크기는 ${MAX_FILE_SIZE / 1024 / 1024}MB를 초과할 수 없습니다.`;
  }

  return null;
};

// Dropzone에서 사용
const handleDrop = (files: File[]) => {
  const file = files[0];
  const error = validateFile(file);

  if (error) {
    notification.error('업로드 실패', error);
    return;
  }

  setSelectedFile(file);
};
```

---

### 5.8 [P2] 사용자 친화적 용어 변경

| 현재 | 개선안 |
|------|--------|
| AI Admission Consultant | AI 입시 컨설턴트 |
| 다중 LLM 분석 | AI 전문가 다각도 분석 |
| GPT-4, Claude, Gemini | 최신 AI 기술 |
| ERROR_BOUNDARY | 일시적인 오류가 발생했습니다 |

---

## 6. 우선순위 로드맵

```
┌─────────────────────────────────────────────────────────────────┐
│                     구현 우선순위 로드맵                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Phase 1 (P0 - 필수)                                           │
│  ├── App.tsx 라우팅 구현 + AppShell 적용                       │
│  ├── 공통 Header 컴포넌트 생성                                 │
│  └── Login.tsx alert() → Notification 교체                     │
│                                                                 │
│  Phase 2 (P1 - 중요)                                           │
│  ├── 통합 에러 처리 훅 생성 (useNotification)                  │
│  ├── 디자인 토큰/상수 통일 (theme/tokens.ts)                   │
│  ├── 분석 취소 기능 추가                                       │
│  ├── 파일 업로드 유효성 검사 강화                              │
│  └── 회원가입/비밀번호 찾기 페이지 추가                        │
│                                                                 │
│  Phase 3 (P2 - 권장)                                           │
│  ├── 용어 사용자 친화적으로 변경                               │
│  ├── 도움말/FAQ 페이지 추가                                    │
│  ├── 온보딩 플로우 구현                                        │
│  └── 분석 기록 목록 기능 추가                                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 7. 핵심 인사이트

> **현재 StudyAI는 개별 페이지 컴포넌트가 기능적으로 구현되어 있으나, 전체 앱 아키텍처(라우팅, 레이아웃, 상태관리)가 미완성 상태입니다.**

### 즉시 해결해야 할 3가지:

1. **App.tsx 라우팅 연결** - 현재 서비스 자체가 불가능한 상태
2. **공통 Header 추가** - 사용자가 사이트 구조를 파악할 수 없음
3. **에러 처리 통일** - alert() 사용은 2026년 기준 심각한 UX 문제

### 예상 효과:

- P0 완료 시: 기본적인 서비스 이용 가능 상태
- P1 완료 시: 일관된 사용자 경험 제공
- P2 완료 시: 사용자 만족도 및 재방문율 향상

---

*Generated by: Sequential Thinking MCP + Nielsen 10 Heuristics Evaluation*
*Analysis Date: 2026-01-20*
