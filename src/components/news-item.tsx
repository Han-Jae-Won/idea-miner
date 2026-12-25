import { saveNews, unsaveNews } from "@/app/saved/actions";
import { formatDate } from "@/lib/format";
import { CLUE_LABEL, type NewsRow } from "@/lib/news";
import { ItemActions } from "./item-actions";
import { ROW } from "./ui";

export const NEWS_COLUMNS = "id,title,org,url,published_at,topics,clues,clue_kinds";
export type NewsItemRow = Pick<NewsRow, "id" | "title" | "org" | "url" | "published_at" | "topics" | "clues" | "clue_kinds">;

/** 뉴스 한 건: 실마리 문장을 함께 보여 주고, 누르면 원문. 아래에 버튼 */
export function NewsItem({ news: n, saved }: { news: NewsItemRow; saved: boolean }) {
  return (
    <li>
      <a href={n.url} target="_blank" rel="noopener noreferrer" className={ROW}>
        <span className="block leading-snug font-medium break-words">{n.title}</span>
        {n.clues.map((c) => (
          <span key={c.kind} className="mt-1.5 block text-sm leading-relaxed break-words text-soft">
            <span className="mr-1.5 font-semibold text-accent">{CLUE_LABEL[c.kind]}</span>
            {c.text}
          </span>
        ))}
        <span className="mt-1.5 block text-xs text-muted">
          {[n.org, formatDate(n.published_at), ...n.topics].filter(Boolean).join(" · ")}
        </span>
      </a>
      <ItemActions title={n.title} ids={[n.id]} saved={saved} save={saveNews} unsave={unsaveNews} promptHref={`/prompt?news=${encodeURIComponent(n.id)}`} />
    </li>
  );
}
