import type { Tag } from "@/components/tags";
import { formatWon, WORK_LABEL, type BidRow } from "./bids";
import { dDayLabel, daysLeft, INTEREST_LABEL, type Interest, type MergedContest } from "./contests";
import { kstToday } from "./format";

/** 마감까지 남은 날의 색: 3일 안은 빨강, 일주일 안은 주황 */
export function deadlineTag(d: number | null): Tag {
  return { text: dDayLabel(d), tone: d === null || d < 0 ? "plain" : d <= 3 ? "red" : d <= 7 ? "amber" : "plain" };
}

/** ISO 시각의 남은 날 (한국 날짜 기준) */
export function daysLeftFromIso(iso: string | null, now: Date): number | null {
  return iso ? daysLeft(kstToday(new Date(iso)), now) : null;
}

/** "대학생, 직장인/일반인" → "대학생 외 1" */
export function shortTarget(target: string | null): string | null {
  if (!target) return null;
  if (target === "제한 없음") return "누구나";
  const [first, ...rest] = target.split(/\s*,\s*/).filter((t) => t && t !== "기타");
  if (!first) return "자격 확인 필요";
  return rest.length > 0 ? `${first} 외 ${rest.length}` : first;
}

export function contestTags(c: Pick<MergedContest, "d_day" | "prize_total" | "prize_first" | "target" | "interests">): Tag[] {
  const prize = c.prize_total ? `상금 ${c.prize_total}` : c.prize_first && `1등 ${c.prize_first}`;
  const who = shortTarget(c.target);
  return [
    deadlineTag(c.d_day),
    ...(prize ? [{ text: prize, tone: "strong" as const }] : []),
    ...(who ? [{ text: who }] : []),
    ...c.interests.slice(0, 1).map((i) => ({ text: INTEREST_LABEL[i as Interest] ?? i, tone: "accent" as const })),
  ];
}

export function bidTags(b: Pick<BidRow, "close_at" | "budget" | "work" | "topics">, now: Date, showWork: boolean): Tag[] {
  const closed = b.close_at !== null && Date.parse(b.close_at) <= now.getTime();
  return [
    closed ? { text: "마감됨" } : deadlineTag(daysLeftFromIso(b.close_at, now)),
    { text: formatWon(b.budget), tone: "strong" },
    ...(showWork ? [{ text: WORK_LABEL[b.work] }] : []),
    ...b.topics.slice(0, 2).map((t) => ({ text: t, tone: "accent" as const })),
  ];
}
