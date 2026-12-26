export type Tag = { text: string; tone?: "plain" | "strong" | "accent" | "red" | "amber" };

const TONE: Record<NonNullable<Tag["tone"]>, string> = {
  plain: "bg-surface text-soft",
  strong: "bg-surface font-semibold text-foreground",
  accent: "bg-accent-soft text-accent",
  red: "bg-red-100 font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300",
  amber: "bg-amber-100 font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
};

/** 제목 아래에 중요한 조건만 모은 짧은 꼬리표 줄 */
export function Tags({ tags }: { tags: Tag[] }) {
  return (
    <span className="mt-1.5 flex flex-wrap gap-1">
      {tags.map((t) => (
        <span key={t.text} className={`rounded-md px-1.5 py-0.5 text-xs whitespace-nowrap tabular-nums ${TONE[t.tone ?? "plain"]}`}>
          {t.text}
        </span>
      ))}
    </span>
  );
}
