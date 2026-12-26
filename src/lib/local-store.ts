/**
 * 브라우저 저장소(localStorage) 기반 보조 데이터 저장소.
 * Supabase 마이그레이션(0009_planner_and_ratings.sql) 적용 전에도
 * 아이디어 평가·상태·한 장 요약, 공모 일정, 공모 신청 기록이 바로 동작하도록 한다.
 */
import { asList, asRecord, createStore } from "./browser-store";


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

export const ideaMetaStore = createStore("idea-miner:idea-meta:v1", asRecord<IdeaMeta>);
export const scheduleStore = createStore("idea-miner:contest-schedule:v1", asList<ContestScheduleItem>);
export const historyStore = createStore("idea-miner:contest-history:v1", asList<ContestHistoryItem>);

export function saveIdeaMeta(ideaId: number | string, meta: IdeaMeta): void {
  ideaMetaStore.set({ ...ideaMetaStore.get(), [String(ideaId)]: meta });
}

export function getIdeaMeta(all: Record<string, IdeaMeta>, ideaId: number | string): IdeaMeta {
  const found = all[String(ideaId)];
  return found ? { ...DEFAULT_IDEA_META, ...found, summary: { ...DEFAULT_IDEA_META.summary, ...found.summary } } : DEFAULT_IDEA_META;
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
