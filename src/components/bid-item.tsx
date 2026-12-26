import { saveBid, unsaveBid } from "@/app/saved/actions";
import type { BidRow } from "@/lib/bids";
import { safeUrl } from "@/lib/contests";
import { formatDate, formatDateTime, kstToday } from "@/lib/format";
import { bidTags } from "@/lib/item-tags";
import { to } from "@/lib/routes";
import { ItemActions } from "./item-actions";
import { ItemCard } from "./item-card";
import { ItemStatusMemo } from "./item-status-memo";

export const BID_COLUMNS = "id,title,agency,demand_org,budget,notice_at,close_at,url,work,topics";
export type BidItemRow = Pick<BidRow, "id" | "title" | "agency" | "demand_org" | "budget" | "notice_at" | "close_at" | "url" | "work" | "topics">;

/** 외주 공고 한 건 */
export function BidItem({ bid: b, saved, now, showWork = false }: { bid: BidItemRow; saved: boolean; now: Date; showWork?: boolean }) {
  const url = safeUrl(b.url ?? "");
  return (
    <ItemCard
      href={url}
      title={b.title}
      tags={bidTags(b, now, showWork)}
      meta={[
        b.demand_org ?? b.agency,
        b.close_at ? `${formatDateTime(b.close_at)} 마감` : "마감일은 공고에서 확인",
        b.notice_at && `${formatDate(b.notice_at)} 게시`,
      ]}
    >
      <ItemActions
        ids={[b.id]}
        saved={saved}
        save={saveBid}
        unsave={unsaveBid}
        copyUrl={url}
        applyHref={to("prompt", { bid: b.id, mode: "apply" })}
        promptHref={to("prompt", { bid: b.id })}
      />
      <ItemStatusMemo kind="bid" id={b.id} title={b.title} deadline={b.close_at && kstToday(new Date(b.close_at))} />
    </ItemCard>
  );
}
