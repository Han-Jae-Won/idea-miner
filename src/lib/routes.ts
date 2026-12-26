/**
 * 홈 카드, 빠른 실행 버튼, 메뉴, 커맨드 팔레트(Cmd+K / Ctrl+K)가
 * 같은 화면 이름과 이동 경로를 한곳에서 참조하도록 모은 목록.
 */
export type AppRoute = {
  href: string;
  label: string;
  group: "홈" | "공모" | "만들기" | "자료" | "저장함" | "기타";
  keywords: string;
};

export const APP_ROUTES: AppRoute[] = [
  { href: "/", label: "홈", group: "홈", keywords: "대시보드 첫화면 오늘" },
  { href: "/contests", label: "공모", group: "공모", keywords: "공모전 대회 일정 신청" },
  { href: "/bids", label: "외주", group: "공모", keywords: "외주 공고 나라장터 입찰" },
  { href: "/topics", label: "주제 뽑기", group: "만들기", keywords: "랜덤 주제 아이디어 뽑기" },
  { href: "/ideas", label: "아이디어", group: "만들기", keywords: "보드 목록 평가 요약" },
  { href: "/prompt", label: "AI에게 시킬 말", group: "만들기", keywords: "프롬프트 복사 설계 조사" },
  { href: "/insights", label: "노려볼 분야", group: "만들기", keywords: "통찰 분석 점수표" },
  { href: "/pains", label: "불편 모음", group: "만들기", keywords: "불편 불만 문제" },
  { href: "/articles", label: "글 찾기", group: "자료", keywords: "okky 사이드프로젝트 글" },
  { href: "/trends", label: "흐름", group: "자료", keywords: "트렌드 차트" },
  { href: "/news", label: "뉴스 실마리", group: "자료", keywords: "정책뉴스 뉴스" },
  { href: "/saved", label: "저장함", group: "저장함", keywords: "관심 저장 북마크" },
  { href: "/search", label: "통합 검색", group: "기타", keywords: "검색 찾기" },
  { href: "/help", label: "도움말", group: "기타", keywords: "파미 설명 안내" },
];

export const HOME_QUICK_LINKS: AppRoute[] = [
  { href: "/contests", label: "공모 찾기", group: "공모", keywords: "" },
  { href: "/bids", label: "외주 공고", group: "공모", keywords: "" },
  { href: "/topics", label: "아이디어 뽑기", group: "만들기", keywords: "" },
  { href: "/prompt?mode=design", label: "AI에게 시킬 말", group: "만들기", keywords: "" },
];
