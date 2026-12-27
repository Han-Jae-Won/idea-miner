import { asRecord, createStore } from "./browser-store";
import { itemHref, itemKey, type ItemKind } from "./item-ref";

/** 공모전·외주 공고마다 이 기기에 적어 두는 것: 신청 상태, 신청 준비 목록, 메모, 결과와 배운 점 */
export type ItemStage = "none" | "interest" | "preparing" | "applied";
export const ITEM_STAGE_LABEL: Record<ItemStage, string> = {
  none: "상태 없음",
  interest: "관심",
  preparing: "준비 중",
  applied: "제출 완료",
};
export const ITEM_STAGE_ORDER: ItemStage[] = ["none", "interest", "preparing", "applied"];

/** before: 마감 며칠 전까지 끝내면 좋은지. 준비 일정(prep-plan.ts)이 마감일에서 거꾸로 세어 날짜를 정한다 */
export type PrepStep = { id: string; label: string; before: number };

/** 신청하기 전에 하나씩 확인할 기본 목록. 외주는 공고 기간이 짧아 일주일 안으로 잡는다 */
export const PREP_STEPS: Record<ItemKind, readonly PrepStep[]> = {
  contest: [
    { id: "rules", label: "모집 요강에서 자격과 마감 시간 확인하기", before: 14 },
    { id: "form", label: "신청서 쓰기", before: 10 },
    { id: "work", label: "제출물(기획서·작품) 만들기", before: 4 },
    { id: "papers", label: "동의서·증명서 같은 서류 챙기기", before: 2 },
    { id: "submit", label: "제출하고 접수됐는지 확인하기", before: 1 },
  ],
  bid: [
    { id: "rules", label: "공고에서 참가 자격과 마감 시간 확인하기", before: 7 },
    { id: "register", label: "나라장터 등록과 인증서 확인하기", before: 6 },
    { id: "form", label: "제안서 쓰기", before: 3 },
    { id: "papers", label: "금액 정하고 제출 서류 챙기기", before: 2 },
    { id: "submit", label: "제출하고 접수됐는지 확인하기", before: 1 },
  ],
};

export type TrackedItem = {
  key: string; // "contest:12", "bid:2026123"
  kind: ItemKind;
  title: string;
  href: string;
  stage: ItemStage;
  memo: string;
  result: string;
  lesson: string;
  /** 끝낸 준비 단계(PREP_STEPS)의 id */
  prep?: string[];
  /** YYYY-MM-DD */
  deadline?: string;
  /** 예전에 쓰던 '오늘 할 일' 표시. 지금은 workspace-store 의 todos 에 적는다 */
  inToday?: boolean;
  updatedAt: string;
};
export type Tracked = Record<string, TrackedItem>;

export const trackedStore = createStore<Tracked>("idea-miner:tracked-items:v1", asRecord<TrackedItem>);

export type ItemRef = { kind: ItemKind; id: string | number; title: string; deadline?: string | null };

export function trackedOf(all: Tracked, item: ItemRef): TrackedItem {
  const key = itemKey(item.kind, item.id);
  const saved: Partial<TrackedItem> = all[key] ?? {};
  return {
    stage: "none",
    memo: "",
    result: "",
    lesson: "",
    updatedAt: "",
    ...saved,
    key,
    kind: item.kind,
    title: item.title,
    href: itemHref(item.kind, item.title),
    deadline: item.deadline ?? saved.deadline,
  };
}

export function track(item: ItemRef, patch: Partial<Pick<TrackedItem, "stage" | "memo" | "result" | "lesson" | "prep">>): boolean {
  const all = trackedStore.get();
  const next = { ...trackedOf(all, item), ...patch, updatedAt: new Date().toISOString() };
  return trackedStore.set({ ...all, [next.key]: next });
}

export function getRecentItems(all: Tracked, limit = 5): TrackedItem[] {
  return Object.values(all)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

export type BoardCard = ItemRef & { key: string; stage: Exclude<ItemStage, "none">; prepDone: number; starred: boolean };
export const BOARD_STAGES = ["interest", "preparing", "applied"] as const;

/** 신청 현황판의 카드. ☆ 관심을 누른 공모전은 상태를 고르지 않았어도 '관심' 칸에 넣는다. 마감이 가까운 것부터 */
export function boardCards(all: Tracked, starred: { id: number; title: string; deadline: string | null }[]): BoardCard[] {
  const stars = new Map(starred.map((s) => [itemKey("contest", s.id), s]));
  const cards = new Map<string, BoardCard>();
  for (const t of Object.values(all)) {
    if (t.kind !== "contest" || t.stage === "none") continue;
    cards.set(t.key, {
      key: t.key,
      kind: "contest",
      id: t.key.slice("contest:".length),
      title: t.title,
      deadline: t.deadline ?? stars.get(t.key)?.deadline ?? null,
      stage: t.stage,
      prepDone: t.prep?.length ?? 0,
      starred: stars.has(t.key),
    });
  }
  for (const [key, s] of stars) {
    if (cards.has(key)) continue;
    cards.set(key, { key, kind: "contest", id: s.id, title: s.title, deadline: s.deadline, stage: "interest", prepDone: all[key]?.prep?.length ?? 0, starred: true });
  }
  return [...cards.values()].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
}
