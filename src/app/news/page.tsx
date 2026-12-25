import type { Metadata } from "next";
import { FilterSelect } from "@/components/filter-select";
import { NEWS_COLUMNS, NewsItem, type NewsItemRow } from "@/components/news-item";
import { Chip, ChipRow, Empty, LIST, Page, PageTitle, Pager, SearchForm } from "@/components/ui";
import { TOPICS } from "@/lib/classify";
import type { NewsState } from "@/lib/collect-news";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import type { TipId } from "@/lib/help";
import { CLUE_LABEL, type ClueKind } from "@/lib/news";

export const metadata: Metadata = { title: "뉴스 실마리 · idea-miner" };

const PAGE_SIZE = 20;
const LIMIT = 1000; // 석 달 치가 수백 건이라 한 번에 읽고 여기서 거른다 (칩의 건수도 같이 계산)

const CLUE_HELP: Record<string, TipId> = { pain: "cluePain", rule: "clueRule", money: "clueMoney", data: "clueData" };

type Search = { q?: string; clue?: string; topic?: string; page?: string };

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function href(base: Search, patch: Search) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch })) if (v && !(k === "page" && v === "1")) p.set(k, v);
  const s = p.toString();
  return s ? `/news?${s}` : "/news";
}

export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const sp = await searchParams;
  const q = one(sp.q).replace(/[%_,()"\\]/g, " ").trim();
  const clue = one(sp.clue) === "all" || Object.hasOwn(CLUE_LABEL, one(sp.clue)) ? one(sp.clue) : ""; // 기본은 실마리가 있는 뉴스만
  const topic = Object.hasOwn(TOPICS, one(sp.topic)) ? one(sp.topic) : "";
  const base: Search = { q, clue, topic };

  let query = db().from("news").select(`${NEWS_COLUMNS},saved_news(news_id)`).order("published_at", { ascending: false }).order("id", { ascending: false }).limit(LIMIT);
  if (q) query = query.or(`title.ilike.%${q}%,subtitle.ilike.%${q}%,body_text.ilike.%${q}%`);
  const [list, last] = await Promise.all([query, db().from("crawl_state").select("value").eq("key", "news").maybeSingle()]);
  if (list.error) throw list.error;
  const all = list.data as unknown as (NewsItemRow & { saved_news: { news_id: string } | null })[];
  const run = last.data?.value as NewsState | undefined;

  const hasClue = (n: NewsItemRow, c: string) => (c === "all" ? true : c ? n.clue_kinds.includes(c as ClueKind) : n.clue_kinds.length > 0);
  const inTopic = topic ? all.filter((n) => n.topics.includes(topic)) : all;
  const inClue = all.filter((n) => hasClue(n, clue));
  const found = inTopic.filter((n) => hasClue(n, clue));
  const topics = Object.keys(TOPICS)
    .map((name) => ({ name, cnt: inClue.filter((n) => n.topics.includes(name)).length }))
    .filter((t) => t.cnt > 0 || t.name === topic)
    .sort((a, b) => b.cnt - a.cnt);
  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(lastPage, Math.max(1, Math.floor(Number(one(sp.page))) || 1));
  const rows = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Page>
      <PageTitle title="뉴스 실마리" help="news" count={`${found.length.toLocaleString()}건`}>
        정부 정책뉴스에서 아이디어의 실마리가 될 문장을 골랐습니다. 단어로 골라서 엉뚱한 문장이 섞이거나 빠질 수 있습니다.
      </PageTitle>
      <div className="mt-4 space-y-3">
        <SearchForm action="/news" q={q} placeholder="뉴스 검색" hidden={{ clue, topic }} />
        <ChipRow label="실마리">
          {["", ...Object.keys(CLUE_LABEL), "all"].map((c) => (
            <Chip key={c} href={href(base, { clue: c })} on={clue === c} count={inTopic.filter((n) => hasClue(n, c)).length} help={CLUE_HELP[c]}>
              {c === "" ? "실마리 있음" : c === "all" ? "모든 뉴스" : CLUE_LABEL[c as ClueKind]}
            </Chip>
          ))}
        </ChipRow>
        <div className="flex gap-2">
          <FilterSelect
            label="분야"
            value={topic}
            options={[
              { value: "", label: "모든 분야", href: href(base, { topic: "" }) },
              ...topics.map((t) => ({ value: t.name, label: `${t.name} (${t.cnt.toLocaleString()})`, href: href(base, { topic: t.name }) })),
            ]}
          />
        </div>
      </div>

      <ul className={`mt-2 ${LIST}`}>
        {rows.map((n) => (
          <NewsItem key={n.id} news={n} saved={n.saved_news !== null} />
        ))}
      </ul>
      {rows.length === 0 && (
        <Empty action={q || topic || clue ? { href: "/news", label: "조건 지우기" } : undefined}>{run ? "조건에 맞는 뉴스가 없습니다." : "아직 수집한 뉴스가 없습니다."}</Empty>
      )}
      <Pager page={page} lastPage={lastPage} href={(n) => href(base, { page: String(n) })} />

      <p className="mt-8 text-center text-xs text-muted">
        {run && `마지막 자동 수집 ${formatDateTime(run.at)} · `}출처: 대한민국 정책브리핑(www.korea.kr), 공공누리 제1유형
      </p>
    </Page>
  );
}
