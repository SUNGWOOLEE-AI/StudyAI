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
