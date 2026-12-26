/**
 * 브라우저 저장소(localStorage) 기반 빠른 작업 기록:
 * - 공모전·외주 공고 상태(관심 / 준비 중 / 신청 끝), 짧은 메모, 결과·배운 점
 * - 홈 '오늘 할 일' 핀 고정 항목
 * - '이어서 보기'용 최근 본 공고 및 작성 중인 프롬프트
 */

export type ItemStage = "none" | "interest" | "preparing" | "applied";
export const ITEM_STAGE_LABEL: Record<ItemStage, string> = {
  none: "상태 없음",
  interest: "관심",
  preparing: "준비 중",
  applied: "신청 끝",
};
export const ITEM_STAGE_ORDER: ItemStage[] = ["none", "interest", "preparing", "applied"];

export type TrackedItem = {
  key: string; // e.g. "contest:12" or "bid:2026123"
  kind: "contest" | "bid";
  title: string;
  href: string;
  stage: ItemStage;
  memo: string;
  result: string;
  lesson: string;
  inToday: boolean;
  updatedAt: string;
};

const KEY = "idea-miner:tracked-items:v1";

export function loadTrackedItems(): Record<string, TrackedItem> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, TrackedItem>) : {};
  } catch {
    return {};
  }
}

export function saveTrackedItem(item: TrackedItem): Record<string, TrackedItem> {
  const all = loadTrackedItems();
  all[item.key] = { ...item, updatedAt: new Date().toISOString() };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(all));
    } catch {}
  }
  return all;
}

export function getTodayItems(all: Record<string, TrackedItem>): TrackedItem[] {
  return Object.values(all)
    .filter((i) => i.inToday)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getRecentItems(all: Record<string, TrackedItem>, limit = 5): TrackedItem[] {
  return Object.values(all)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}
