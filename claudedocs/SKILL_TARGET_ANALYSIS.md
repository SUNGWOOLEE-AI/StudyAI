# 스킬대상확인 (Skill Target Identification) 분석 보고서

> 분석일: 2026-01-22
> 목적: 반복성이 강하거나 동일성이 유지되는 개발 과정을 Skills/Sub-agents로 전환하기 위한 후보 식별

---

## 1. 스킬대상확인이란?

**정의**: 프로젝트 개발 과정에서 매우 반복성이 강하거나 동일성이 유지되는 과정을 식별하여 Skills 또는 Sub-agents로 자동화하기 위한 분석 과정

**목적**:
- 토큰 소모량 감소
- 개발 속도 향상
- 일관된 품질 유지
- 휴먼 에러 감소

---

## 2. 토큰 소모량 분석

### 2.1 작업 유형별 토큰 소모 추정

| 작업 유형 | 평균 토큰 | 빈도 | 총 소모 | 자동화 가능성 |
|----------|----------|------|---------|--------------|
| **빌드-테스트-배포 사이클** | ~3,000 | 높음 (10+/세션) | ~30,000 | ⭐⭐⭐⭐⭐ |
| **파일 탐색/컨텍스트 수집** | ~5,000 | 매우 높음 | ~50,000 | ⭐⭐⭐⭐ |
| **TypeScript 에러 수정** | ~2,000 | 중간 (5+/세션) | ~10,000 | ⭐⭐⭐⭐⭐ |
| **Git 커밋 및 푸시** | ~1,500 | 중간 | ~7,500 | ⭐⭐⭐⭐⭐ |
| **Playwright 테스트 사이클** | ~4,000 | 중간 | ~20,000 | ⭐⭐⭐⭐ |
| **엔티티-서비스-컨트롤러 생성** | ~8,000 | 낮음 | ~16,000 | ⭐⭐⭐⭐ |
| **API 엔드포인트 CRUD** | ~6,000 | 중간 | ~18,000 | ⭐⭐⭐⭐ |
| **컴포넌트 생성 및 연결** | ~4,000 | 중간 | ~12,000 | ⭐⭐⭐ |

### 2.2 토큰 낭비 패턴

```
🔴 높은 낭비 (반복 읽기)
├── 동일 파일 반복 Read (평균 3회/파일)
├── 빌드 에러 → 수정 → 빌드 반복 (평균 2-3회)
├── 스크린샷 촬영 후 Read (이미지 토큰 높음)
└── 서버 상태 확인 반복

🟡 중간 낭비 (비효율적 탐색)
├── Glob/Grep 후 결과 파일 개별 Read
├── 에러 메시지 분석 후 관련 파일 탐색
└── 테스트 실패 → 디버깅 사이클

🟢 낮은 낭비 (필수 작업)
├── 초기 컨텍스트 수집
├── 코드 작성/수정
└── 사용자 응답 생성
```

### 2.3 세션별 토큰 소모 패턴

```
일반적인 기능 구현 세션:
┌─────────────────────────────────────────────────────────┐
│ 1. 컨텍스트 수집    [████████░░] ~15,000 토큰 (30%)     │
│ 2. 코드 작성        [██████░░░░] ~10,000 토큰 (20%)     │
│ 3. 빌드/테스트 반복 [████████████] ~20,000 토큰 (40%)  │ ← 최적화 대상
│ 4. 배포/검증        [███░░░░░░░] ~5,000 토큰 (10%)      │
│                                                         │
│ 총: ~50,000 토큰/기능                                    │
└─────────────────────────────────────────────────────────┘
```

---

## 3. 식별된 반복 패턴 (스킬 후보)

### 3.1 🔴 최우선 스킬 후보 (토큰 절감 효과 높음)

#### SKILL-001: `build-test-deploy` (빌드-테스트-배포)
```
반복 패턴:
1. npm run build
2. 에러 확인 → 수정 (반복)
3. 서버 시작
4. Playwright 테스트
5. 스크린샷 확인
6. git commit
7. Cloudflare 배포

현재 토큰: ~8,000/사이클
스킬 후 예상: ~2,000/사이클
절감률: 75%
```

**구현 제안**:
```yaml
skill: build-test-deploy
triggers:
  - "빌드하고 테스트해줘"
  - "배포해줘"
  - "테스트 후 배포"
steps:
  - build: { retry: 3, fix_errors: true }
  - test: { type: playwright, pages: ["/", "/guest-upload"] }
  - deploy: { platform: cloudflare, project: studyai }
```

#### SKILL-002: `typescript-error-fix` (TypeScript 에러 자동 수정)
```
반복 패턴:
1. npm run build
2. 에러 파싱 (unused imports, type-only imports, etc.)
3. 각 에러 파일 Read
4. Edit으로 수정
5. 다시 빌드 확인

현재 토큰: ~3,000/빌드 에러
스킬 후 예상: ~500/빌드 에러
절감률: 83%
```

**구현 제안**:
```yaml
skill: typescript-error-fix
triggers:
  - build_error_detected
  - "타입 에러 수정해줘"
auto_fix_patterns:
  - unused_import: remove
  - type_only_import: add_type_keyword
  - missing_export: add_export
  - implicit_any: infer_or_ask
```

#### SKILL-003: `entity-crud-generator` (백엔드 CRUD 생성)
```
반복 패턴:
1. Entity 생성 (TypeORM)
2. Service 생성 (CRUD 메서드)
3. Controller 생성 (REST 엔드포인트)
4. Routes 등록
5. data-source.ts에 엔티티 추가

현재 토큰: ~8,000/엔티티
스킬 후 예상: ~1,500/엔티티
절감률: 81%
```

**구현 제안**:
```yaml
skill: entity-crud-generator
triggers:
  - "엔티티 만들어줘"
  - "CRUD API 생성"
input:
  - entity_name: string
  - fields: { name: type }[]
  - relations: { type: string, target: string }[]
output:
  - entities/{EntityName}.ts
  - services/{entity}.service.ts
  - controllers/{entity}.controller.ts
  - routes/{entity}.routes.ts
  - [update] data-source.ts
```

### 3.2 🟡 중간 우선순위 스킬 후보

#### SKILL-004: `react-component-scaffold` (React 컴포넌트 생성)
```
반복 패턴:
1. 컴포넌트 파일 생성
2. Import 문 작성 (Mantine, icons, etc.)
3. Props 인터페이스 정의
4. 기본 구조 작성
5. 페이지에서 import

토큰 절감 예상: 60%
```

#### SKILL-005: `playwright-visual-test` (비주얼 테스트)
```
반복 패턴:
1. 서버 상태 확인
2. playwright_navigate
3. 폼 입력 (fill, click, select)
4. playwright_screenshot
5. Read 스크린샷 (이미지 토큰 높음!)
6. 결과 설명

토큰 절감 예상: 50% (특히 이미지 토큰)
```

#### SKILL-006: `git-smart-commit` (스마트 커밋)
```
반복 패턴:
1. git status
2. git diff (변경 내용 확인)
3. 커밋 메시지 생성
4. git add + commit
5. (선택) push

토큰 절감 예상: 70%
```

### 3.3 🟢 낮은 우선순위 (향후 검토)

| 스킬 | 설명 | 절감 예상 |
|------|------|----------|
| `api-client-generator` | 백엔드 API에 맞는 프론트엔드 클라이언트 자동 생성 | 40% |
| `mantine-form-builder` | Mantine 폼 컴포넌트 자동 생성 | 35% |
| `env-sync` | .env 파일과 설정 동기화 | 30% |
| `migration-generator` | TypeORM 마이그레이션 자동 생성 | 45% |

---

## 4. 프로젝트별 특화 패턴

### StudyAI 프로젝트 특화

```
[높은 반복성]
├── 생기부 파싱 엔티티 생성 (16개 유사 구조)
├── Mantine UI 컴포넌트 패턴
├── 인증 관련 API 엔드포인트
└── Cloudflare Pages 배포

[일관성 필요]
├── 에러 응답 형식 통일
├── 한국어 UI 텍스트 패턴
├── 폼 검증 로직 (이메일, 전화번호)
└── API 응답 구조 { success, data, message }
```

---

## 5. 스킬 구현 우선순위 매트릭스

```
                    토큰 절감 효과
                    낮음          높음
                ┌─────────────────────┐
        높 │  SKILL-006   │  SKILL-001  │
        음 │  git-commit  │  build-test │
반      │              │  -deploy    │
복      ├─────────────────────┤
빈      │  SKILL-004   │  SKILL-002  │
도      │  react-comp  │  ts-error   │
        │              │  -fix       │
        낮 ├─────────────────────┤
        음 │  api-client │  SKILL-003  │
           │  generator  │  entity-crud│
                └─────────────────────┘

우선순위: SKILL-001 > SKILL-002 > SKILL-003 > SKILL-006
```

---

## 6. 즉시 적용 가능한 최적화

### 6.1 토큰 절감 팁 (스킬 없이도 적용 가능)

```typescript
// ❌ 비효율: 개별 Read 반복
Read(file1) → Read(file2) → Read(file3)

// ✅ 효율: 병렬 Read
parallel([Read(file1), Read(file2), Read(file3)])
```

```typescript
// ❌ 비효율: 빌드 후 전체 출력 읽기
npm run build 2>&1 (전체 출력)

// ✅ 효율: 에러만 필터링
npm run build 2>&1 | grep -E "error|Error"
```

### 6.2 이미지 토큰 최적화

```
스크린샷 촬영 → Read 이미지 = 높은 토큰 소모

최적화:
1. fullPage: false (필요한 부분만)
2. 확인 필요시만 Read (자동 확인 신뢰)
3. 텍스트 기반 검증 우선 (playwright_get_visible_text)
```

---

## 7. 결론 및 권장사항

### 즉시 구현 권장 스킬 (ROI 높음)

1. **`build-test-deploy`**: 가장 빈번, 가장 높은 토큰 소모
2. **`typescript-error-fix`**: 빌드 사이클마다 발생
3. **`entity-crud-generator`**: 백엔드 개발 표준화

### 예상 총 토큰 절감

| 스킬 | 세션당 절감 | 월간 절감 (20세션 가정) |
|------|-----------|----------------------|
| build-test-deploy | ~18,000 | ~360,000 |
| typescript-error-fix | ~7,500 | ~150,000 |
| entity-crud-generator | ~6,500 | ~130,000 |
| **총계** | **~32,000** | **~640,000** |

---

*이 문서는 스킬대상확인 분석의 일부로 작성되었으며, 지속적으로 업데이트됩니다.*
