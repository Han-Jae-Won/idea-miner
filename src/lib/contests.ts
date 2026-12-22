/** contest-crawler 저장소가 매일 채우는 공모전 데이터 (contests_open 뷰 = 접수 중, 사이트 간 중복 제거) */
export type ContestRow = {
  id: number;
  source: string;
  title: string;
  host: string | null;
  interests: string[];
  target: string | null;
  start_date: string | null;
  end_date: string | null;
  url: string;
  first_seen_at: string;
  d_day: number | null;
  prize_first: string | null;
  prize_total: string | null;
};

export const INTEREST_LABEL = {
  dev_ai_startup: "개발·AI·창업",
  naming_slogan: "네이밍·슬로건",
  video: "영상",
  image: "이미지·디자인",
} as const;
export type Interest = keyof typeof INTEREST_LABEL;

export const SOURCE_LABEL = {
  linkareer: "링커리어",
  wevity: "위비티",
  contestkorea: "콘테스트코리아",
  thinkcontest: "씽굿",
} as const;
export type Source = keyof typeof SOURCE_LABEL;

export function dDayLabel(d: number | null): string {
  if (d === null) return "마감 미정";
  return d <= 0 ? "오늘 마감" : `D-${d}`;
}

/** 크롤링한 주소이므로 http(s)만 링크로 쓴다 */
export function safeUrl(url: string): string | undefined {
  return /^https?:\/\//i.test(url) ? url : undefined;
}
