import type { Metadata } from "next";
import { FilterSelect } from "@/components/filter-select";
import { NewsItem } from "@/components/news-item";
import { Chip, ChipRow, Empty, LIST, Page, PageTitle, Pager, SearchForm } from "@/components/ui";
import { TOPICS } from "@/lib/classify";
import { formatDateTime } from "@/lib/format";
import type { TipId } from "@/lib/help";
import { CLUE_LABEL, type ClueKind } from "@/lib/news";
import { loadNewsPageData } from "@/lib/news-data";

export const metadata: Metadata = { title: "뉴스 실마리 · idea-miner" };

const CLUE_HELP: Record<string, TipId> = { pain: "cluePain", rule: "clueRule", money: "clueMoney", data: "clueData" };

type Search = { q?: string; clue?: string; topic?: string; saved?: string; page?: string };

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
  const clue = one(sp.clue) === "all" || Object.hasOwn(CLUE_LABEL, one(sp.clue)) ? one(sp.clue) : "";
  const topic = Object.hasOwn(TOPICS, one(sp.topic)) ? one(sp.topic) : "";
  const savedOnly = one(sp.saved) === "1";
  const requestedPage = Math.max(1, Math.floor(Number(one(sp.page))) || 1);
  const base: Search = { q, clue, topic, saved: savedOnly ? "1" : "" };

  const { rows, totalCount, page, lastPage, topics, clueCounts, savedCount, run } = await loadNewsPageData({
    q,
    clue,
    topic,
    savedOnly,
    page: requestedPage,
  });

  return (
    <Page>
      <PageTitle title="뉴스 실마리" guide="news" count={`${totalCount.toLocaleString()}건`}>
        정부 뉴스에서 아이디어가 될 문장을 골랐습니다. 엉뚱한 문장이 섞일 수 있습니다.
      </PageTitle>
      <div className="mt-4 space-y-3">
        <SearchForm action="/news" q={q} placeholder="뉴스 검색" hidden={{ clue, topic, saved: savedOnly ? "1" : "" }} />
        <ChipRow label="실마리">
          {["", ...Object.keys(CLUE_LABEL), "all"].map((c) => (
            <Chip key={c} href={href(base, { clue: c, page: "" })} on={clue === c} count={clueCounts[c] ?? 0} help={CLUE_HELP[c]}>
              {c === "" ? "실마리 있음" : c === "all" ? "모든 뉴스" : CLUE_LABEL[c as ClueKind]}
            </Chip>
          ))}
          <Chip href={href(base, { saved: savedOnly ? "" : "1", page: "" })} on={savedOnly} count={savedCount}>
            ★ 관심만
          </Chip>
        </ChipRow>
        <div className="flex gap-2">
          <FilterSelect
            label="분야"
            value={topic}
            options={[
              { value: "", label: "모든 분야", href: href(base, { topic: "", page: "" }) },
              ...topics.map((t) => ({ value: t.name, label: `${t.name} (${t.cnt.toLocaleString()})`, href: href(base, { topic: t.name, page: "" }) })),
            ]}
          />
        </div>
      </div>

      <ul className={`mt-2 ${LIST}`}>
        {rows.map((n) => (
          <NewsItem key={n.id} news={n} saved={n.saved} />
        ))}
      </ul>
      {rows.length === 0 && !run && !savedOnly && (
        <div className="mt-4 rounded-xl border border-line bg-surface/50 p-5 text-center text-sm leading-relaxed">
          <p className="font-bold">뉴스 실마리를 준비 중입니다</p>
          <p className="mt-1 text-muted">
            정책브리핑 API 활용신청과 DB 마이그레이션(<code>0008_news.sql</code>) 및 첫 수집이 끝나면 이곳에 자동으로 뉴스가 나타납니다.
          </p>
        </div>
      )}
      {rows.length === 0 && (run || savedOnly) && (
        <Empty action={q || topic || clue || savedOnly ? { href: "/news", label: "조건 지우기" } : undefined}>
          {savedOnly ? "관심 표시한 뉴스가 없습니다." : "조건에 맞는 뉴스가 없습니다."}
        </Empty>
      )}
      <Pager page={page} lastPage={lastPage} href={(n) => href(base, { page: String(n) })} />

      <p className="mt-8 text-center text-xs text-muted">
        {run && `마지막 자동 수집 ${formatDateTime(run.at)} · `}출처: 대한민국 정책브리핑(www.korea.kr), 공공누리 제1유형
      </p>
    </Page>
  );
}
