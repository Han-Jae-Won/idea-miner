import { saveContest, unsaveContest } from "@/app/saved/actions";
import { INTEREST_LABEL, SOURCE_LABEL, dDayLabel, safeUrl, type Interest, type MergedContest, type Source } from "@/lib/contests";
import { ItemActions } from "./item-actions";
import { ROW } from "./ui";

function dDayColor(d: number | null): string {
  if (d === null || d < 0) return "text-muted";
  if (d <= 3) return "text-red-600 dark:text-red-400";
  if (d <= 7) return "text-amber-700 dark:text-amber-400";
  return "text-muted";
}

/** 공모전 한 건: 누르면 원문, 아래에 버튼 */
export function ContestItem({ contest: c, saved }: { contest: MergedContest; saved: boolean }) {
  return (
    <li>
      <a href={safeUrl(c.url)} target="_blank" rel="noopener noreferrer" className={ROW}>
        <span className="flex gap-3">
          <span className={`w-16 shrink-0 pt-0.5 text-sm font-semibold tabular-nums ${dDayColor(c.d_day)}`}>{dDayLabel(c.d_day)}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium leading-snug break-words">{c.title}</span>
            <span className="mt-1 block text-xs text-muted">
              {[c.host, c.end_date && `${c.end_date.replaceAll("-", ".")} 마감`, SOURCE_LABEL[c.source as Source] ?? c.source].filter(Boolean).join(" · ")}
            </span>
            {(c.prize_first || c.prize_total) && (
              <span className="mt-1 block text-sm">
                {c.prize_first && <span className="font-semibold">1등 {c.prize_first}</span>}
                {c.prize_first && c.prize_total && <span className="text-muted"> · </span>}
                {c.prize_total && <span className="text-soft">총상금 {c.prize_total}</span>}
              </span>
            )}
            {c.target && <span className="mt-1 block text-xs text-soft">자격 {c.target}</span>}
            {c.interests.length > 0 && (
              <span className="mt-1 block text-xs text-accent">{c.interests.map((i) => INTEREST_LABEL[i as Interest] ?? i).join(" · ")}</span>
            )}
          </span>
        </span>
      </a>
      {/* 휴대폰에서는 버튼 세 개가 한 줄에 들어가게 왼쪽 끝에서 시작한다 */}
      <div className="sm:pl-19">
        {c.others.length > 0 && (
          <p className="-mt-2 pb-2 pl-19 text-xs text-muted sm:pl-0">
            같은 공모전{" "}
            {c.others.map((o) => (
              <a key={o.id} href={safeUrl(o.url)} title={o.title} target="_blank" rel="noopener noreferrer" className="mr-2 inline-block py-1.5 underline">
                {SOURCE_LABEL[o.source as Source] ?? o.source} ↗
              </a>
            ))}
          </p>
        )}
        <ItemActions
          title={c.title}
          ids={[c.id, ...c.others.map((o) => o.id)]}
          saved={saved}
          save={saveContest}
          unsave={unsaveContest}
          copyUrl={safeUrl(c.url)}
          // 프롬프트는 서비스를 기획하는 글이라 영상·네이밍 공모전에는 맞지 않는다
          promptHref={c.interests.includes("dev_ai_startup") ? `/prompt?contest=${c.id}` : undefined}
        />
      </div>
    </li>
  );
}
