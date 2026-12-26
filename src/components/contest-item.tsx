import { saveContest, unsaveContest } from "@/app/saved/actions";
import { SOURCE_LABEL, safeUrl, type MergedContest, type Source } from "@/lib/contests";
import { contestTags } from "@/lib/item-tags";
import { to } from "@/lib/routes";
import { ItemActions } from "./item-actions";
import { ItemCard } from "./item-card";
import { ItemStatusMemo } from "./item-status-memo";

const sourceName = (s: string) => SOURCE_LABEL[s as Source] ?? s;

/** 공모전 한 건 */
export function ContestItem({ contest: c, saved }: { contest: MergedContest; saved: boolean }) {
  return (
    <ItemCard
      href={safeUrl(c.url)}
      title={c.title}
      tags={contestTags(c)}
      meta={[
        c.host,
        c.end_date && `${c.end_date.replaceAll("-", ".")} 마감`,
        c.prize_total && c.prize_first && `1등 ${c.prize_first}`,
        c.target?.includes(",") && `자격 ${c.target}`,
        sourceName(c.source),
      ]}
    >
      {c.others.length > 0 && (
        <p className="-mt-2 w-full text-xs text-muted">
          같은 공모전{" "}
          {c.others.map((o) => (
            <a key={o.id} href={safeUrl(o.url)} title={o.title} target="_blank" rel="noopener noreferrer" className="mr-2 inline-block py-1.5 underline">
              {sourceName(o.source)} ↗
            </a>
          ))}
        </p>
      )}
      <ItemActions
        ids={[c.id, ...c.others.map((o) => o.id)]}
        saved={saved}
        save={saveContest}
        unsave={unsaveContest}
        copyUrl={safeUrl(c.url)}
        applyHref={to("prompt", { contest: c.id, mode: "apply" })}
        // 서비스를 기획하는 글이라 영상·네이밍 공모전에는 맞지 않는다
        promptHref={c.interests.includes("dev_ai_startup") ? to("prompt", { contest: c.id }) : undefined}
      />
      <ItemStatusMemo kind="contest" id={c.id} title={c.title} deadline={c.end_date} />
    </ItemCard>
  );
}
