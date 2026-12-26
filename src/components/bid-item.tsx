import { saveBid, unsaveBid } from "@/app/saved/actions";
import { WORK_LABEL, formatWon, type BidRow } from "@/lib/bids";
import { safeUrl } from "@/lib/contests";
import { formatDate, formatDateTime } from "@/lib/format";
import { DeadlineBadge, daysLeftFromIso } from "./deadline-badge";
import { ItemActions } from "./item-actions";
import { ItemStatusMemo } from "./item-status-memo";
import { ROW } from "./ui";

export const BID_COLUMNS = "id,title,agency,demand_org,budget,notice_at,close_at,url,work,topics";
export type BidItemRow = Pick<BidRow, "id" | "title" | "agency" | "demand_org" | "budget" | "notice_at" | "close_at" | "url" | "work" | "topics">;

/** 외주 공고 한 건: 누르면 원문, 마감 임박 표시, 아래에 버튼 */
export function BidItem({ bid: b, saved, now, showWork = false }: { bid: BidItemRow; saved: boolean; now: Date; showWork?: boolean }) {
  const closed = b.close_at !== null && Date.parse(b.close_at) <= now.getTime();
  const dDay = b.close_at ? daysLeftFromIso(b.close_at, now) : null;
  return (
    <li>
      <a href={safeUrl(b.url ?? "")} target="_blank" rel="noopener noreferrer" className={ROW}>
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0 flex-1 leading-snug font-medium break-words">{b.title}</span>
          {b.close_at && !closed && (
            <span className="shrink-0 pt-0.5">
              <DeadlineBadge dDay={dDay} compact />
            </span>
          )}
        </span>
        <span className="mt-1 block text-sm">
          <span className="font-semibold">{formatWon(b.budget)}</span>
          <span className="text-muted">
            {" · "}
            {b.close_at ? (closed ? "마감됨" : `${formatDateTime(b.close_at)} 마감`) : "마감일은 공고에서 확인"}
          </span>
        </span>
        <span className="mt-1 block text-xs text-muted">
          {[b.demand_org ?? b.agency, b.notice_at && `${formatDate(b.notice_at)} 게시`, showWork && WORK_LABEL[b.work]].filter(Boolean).join(" · ")}
        </span>
        {b.topics.length > 0 && <span className="mt-1 block text-xs text-accent">{b.topics.join(" · ")}</span>}
      </a>
      <ItemActions title={b.title} ids={[b.id]} saved={saved} save={saveBid} unsave={unsaveBid} promptHref={`/prompt?bid=${encodeURIComponent(b.id)}`} />
      <ItemStatusMemo kind="bid" id={b.id} title={b.title} href={`/bids?q=${encodeURIComponent(b.title)}`} />
    </li>
  );
}
