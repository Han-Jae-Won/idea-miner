import { dDayLabel, daysLeft } from "@/lib/contests";

export function deadlineTone(d: number | null): { className: string; badge: string | null } {
  if (d === null || d < 0) return { className: "text-muted", badge: null };
  if (d <= 3) return { className: "text-red-600 dark:text-red-400", badge: "마감 임박" };
  if (d <= 7) return { className: "text-amber-700 dark:text-amber-400", badge: "곧 마감" };
  return { className: "text-muted", badge: null };
}

/** ISO 날짜 문자열의 남은 날을 계산한다 (KST 기준) */
export function daysLeftFromIso(iso: string | null, now: Date): number | null {
  if (!iso) return null;
  const kstDate = new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10);
  return daysLeft(kstDate, now);
}

/** 공모전·외주 공고에서 함께 쓰는 마감 D-day 표시 */
export function DeadlineBadge({ dDay, compact = false }: { dDay: number | null; compact?: boolean }) {
  const tone = deadlineTone(dDay);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`font-semibold tabular-nums ${compact ? "text-xs" : "text-sm"} ${tone.className}`}>{dDayLabel(dDay)}</span>
      {tone.badge && (
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            dDay !== null && dDay <= 3
              ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
          }`}
        >
          {tone.badge}
        </span>
      )}
    </span>
  );
}
