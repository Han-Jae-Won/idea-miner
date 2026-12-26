/**
 * 브라우저 저장소(localStorage) 기반 보조 데이터 저장소.
 * Supabase 마이그레이션(0009_planner_and_ratings.sql) 적용 전에도
 * 아이디어 평가·상태·한 장 요약, 공모 일정, 공모 신청 기록이 바로 동작하도록 한다.
 */

export type RatingLevel = "low" | "mid" | "high";
export const RATING_LABEL: Record<RatingLevel, string> = {
  low: "낮음",
  mid: "보통",
  high: "높음",
};
export const RATING_ORDER: RatingLevel[] = ["low", "mid", "high"];

export type IdeaStatus = "idea" | "preparing" | "submitted" | "done";
export const IDEA_STATUS_LABEL: Record<IdeaStatus, string> = {
  idea: "아이디어",
  preparing: "준비 중",
  submitted: "신청함",
  done: "완료",
};
export const IDEA_STATUS_ORDER: IdeaStatus[] = ["idea", "preparing", "submitted", "done"];

export type IdeaSummary = {
  problem: string;
  solution: string;
  impact: string;
};

export type IdeaMeta = {
  status: IdeaStatus;
  necessity: RatingLevel;
  contestFit: RatingLevel;
  ease: RatingLevel;
  summary: IdeaSummary;
};

export const DEFAULT_IDEA_META: IdeaMeta = {
  status: "idea",
  necessity: "mid",
  contestFit: "mid",
  ease: "mid",
  summary: { problem: "", solution: "", impact: "" },
};

export type ContestScheduleItem = {
  id: string;
  title: string;
  deadline: string; // YYYY-MM-DD
  url: string;
  ideaId: string;
  ideaTitle: string;
};

export type ContestHistoryItem = {
  id: string;
  contestName: string;
  result: string;
  feedback: string;
  nextChange: string;
  ideaId: string;
  ideaTitle: string;
  appliedAt: string; // YYYY-MM-DD
};

const KEYS = {
  ideaMeta: "idea-miner:idea-meta:v1",
  contestSchedule: "idea-miner:contest-schedule:v1",
  contestHistory: "idea-miner:contest-history:v1",
} as const;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 꽉 찼거나 차단된 브라우저에서는 조용히 무시한다
  }
}

export function loadAllIdeaMeta(): Record<string, IdeaMeta> {
  return readJson<Record<string, IdeaMeta>>(KEYS.ideaMeta, {});
}

export function saveIdeaMeta(ideaId: number | string, meta: IdeaMeta): void {
  const all = loadAllIdeaMeta();
  all[String(ideaId)] = meta;
  writeJson(KEYS.ideaMeta, all);
}

export function getIdeaMeta(all: Record<string, IdeaMeta>, ideaId: number | string): IdeaMeta {
  const found = all[String(ideaId)];
  return found ? { ...DEFAULT_IDEA_META, ...found, summary: { ...DEFAULT_IDEA_META.summary, ...found.summary } } : DEFAULT_IDEA_META;
}

export function loadContestSchedule(): ContestScheduleItem[] {
  return readJson<ContestScheduleItem[]>(KEYS.contestSchedule, []);
}

export function saveContestSchedule(items: ContestScheduleItem[]): void {
  writeJson(KEYS.contestSchedule, items);
}

export function loadContestHistory(): ContestHistoryItem[] {
  return readJson<ContestHistoryItem[]>(KEYS.contestHistory, []);
}

export function saveContestHistory(items: ContestHistoryItem[]): void {
  writeJson(KEYS.contestHistory, items);
}

/** 마감일 가까운 순으로 정렬한다 (마감일 없는 항목은 맨 뒤) */
export function sortScheduleByDeadline<T extends { deadline: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return a.deadline.localeCompare(b.deadline);
  });
}

/** 평가 점수를 비교용 숫자(3~9)로 바꾼다 */
export function ratingScore(meta: Pick<IdeaMeta, "necessity" | "contestFit" | "ease">): number {
  const map: Record<RatingLevel, number> = { low: 1, mid: 2, high: 3 };
  return map[meta.necessity] + map[meta.contestFit] + map[meta.ease];
}

/** 공모 신청용 한 장 요약 복사 문자열 */
export function formatOnePageSummary(title: string, body: string, summary: IdeaSummary): string {
  return [
    `# 공모 신청 한 장 요약`,
    ``,
    `## 아이디어 제목`,
    title.trim() || "(제목 없음)",
    ``,
    `## 아이디어 내용`,
    body.trim() || "(내용 없음)",
    ``,
    `## 해결할 불편`,
    summary.problem.trim() || "(작성 전)",
    ``,
    `## 만들 것`,
    summary.solution.trim() || "(작성 전)",
    ``,
    `## 기대할 변화`,
    summary.impact.trim() || "(작성 전)",
  ].join("\n");
}
