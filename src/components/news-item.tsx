import { saveNews, unsaveNews } from "@/app/saved/actions";
import { formatDate } from "@/lib/format";
import { CLUE_LABEL, type NewsRow } from "@/lib/news";
import { to } from "@/lib/routes";
import { ItemActions } from "./item-actions";
import { ItemCard } from "./item-card";

export const NEWS_COLUMNS = "id,title,org,url,published_at,topics,clues,clue_kinds";
export type NewsItemRow = Pick<NewsRow, "id" | "title" | "org" | "url" | "published_at" | "topics" | "clues" | "clue_kinds">;

/** 뉴스 한 건: 실마리 문장을 함께 보여 준다 */
export function NewsItem({ news: n, saved }: { news: NewsItemRow; saved: boolean }) {
  return (
    <ItemCard
      href={n.url}
      title={n.title}
      meta={[n.org, formatDate(n.published_at), ...n.topics]}
      body={n.clues.map((c) => (
        <span key={c.kind} className="mt-1.5 block text-sm leading-relaxed break-words text-soft">
          <span className="mr-1.5 font-semibold text-accent">{CLUE_LABEL[c.kind]}</span>
          {c.text}
        </span>
      ))}
    >
      <ItemActions ids={[n.id]} saved={saved} save={saveNews} unsave={unsaveNews} promptHref={to("prompt", { news: n.id })} />
    </ItemCard>
  );
}
