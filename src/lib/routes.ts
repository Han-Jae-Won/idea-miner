/**
 * 앱 안에서 이동할 수 있는 화면의 목록. 메뉴, 홈의 카드와 바로 가기, 빠른 찾기, 도움말이 모두 여기서 이름과 주소를 가져다 쓴다.
 * 화면을 옮기거나 더하면 여기만 고친다. 주소마다 실제 화면이 있는지는 routes.test.ts 가 확인한다.
 */
export type RouteGroup = "홈" | "공모" | "만들기" | "자료" | "저장함" | "기타";
export type AppRoute = { href: string; label: string; group: RouteGroup; keywords: string };

const routes = {
  home: { href: "/", label: "홈", group: "홈", keywords: "대시보드 첫화면 오늘 할 일" },
  contests: { href: "/contests", label: "공모", group: "공모", keywords: "공모전 대회 일정 신청 소개 문구 자주 쓰는 문장" },
  bids: { href: "/bids", label: "외주", group: "공모", keywords: "외주 공고 나라장터 입찰" },
  topics: { href: "/topics", label: "주제 뽑기", group: "만들기", keywords: "랜덤 주제 아이디어 뽑기" },
  ideas: { href: "/ideas", label: "아이디어", group: "만들기", keywords: "보드 목록 평가 요약 노트" },
  prompt: { href: "/prompt", label: "AI에게 시킬 말", group: "만들기", keywords: "프롬프트 복사 설계 조사 신청 글 저장 자주 쓰는 문장 자기소개 기획 이유" },
  insights: { href: "/insights", label: "노려볼 분야", group: "만들기", keywords: "통찰 분석 점수표" },
  pains: { href: "/pains", label: "불편 모음", group: "만들기", keywords: "불편 불만 문제" },
  articles: { href: "/articles", label: "글 찾기", group: "자료", keywords: "okky 사이드프로젝트 글" },
  trends: { href: "/trends", label: "흐름", group: "자료", keywords: "트렌드 차트" },
  news: { href: "/news", label: "뉴스 실마리", group: "자료", keywords: "정책뉴스 뉴스" },
  saved: { href: "/saved", label: "저장함", group: "저장함", keywords: "관심 저장 북마크" },
  works: { href: "/works", label: "내가 만든 것", group: "저장함", keywords: "결과물 작품 앱 웹 주소 포트폴리오" },
  search: { href: "/search", label: "통합 검색", group: "기타", keywords: "검색 찾기" },
  help: { href: "/help", label: "도움말", group: "기타", keywords: "파미 설명 안내 따라 하기" },
} satisfies Record<string, AppRoute>;

export type RouteId = keyof typeof routes;
export const ROUTES: Record<RouteId, AppRoute> = routes;
export const ROUTE_IDS = Object.keys(routes) as RouteId[];

/** 화면 주소. 빈 값은 주소에 넣지 않는다 */
export function to(id: RouteId, params: Record<string, string | number | undefined> = {}): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `${ROUTES[id].href}?${s}` : ROUTES[id].href;
}

/** 메뉴 묶음과 그 안의 화면. '기타'는 메뉴에 넣지 않는다 */
export const NAV_GROUPS = (["홈", "공모", "만들기", "자료", "저장함"] as const).map((label) => ({
  label,
  ids: ROUTE_IDS.filter((id) => ROUTES[id].group === label),
}));

/** 홈의 바로 가기. 누르고 싶은 말로 이름만 바꾼다 */
export const HOME_QUICK_LINKS: { href: string; label: string }[] = [
  { href: to("contests"), label: "공모 찾기" },
  { href: to("bids"), label: "외주 공고" },
  { href: to("topics"), label: "아이디어 뽑기" },
  { href: to("prompt", { mode: "design" }), label: ROUTES.prompt.label },
];
