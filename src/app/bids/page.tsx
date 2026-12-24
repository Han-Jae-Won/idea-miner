import type { Metadata } from "next";
import { FilterSelect } from "@/components/filter-select";
import { Chip, ChipRow, Empty, LIST, Page, PageTitle, Pager, ROW, SearchForm } from "@/components/ui";
import { OPEN_DAYS_WITHOUT_CLOSE, WORK_LABEL, formatWon, type BidRow, type Work } from "@/lib/bids";
import { TOPICS } from "@/lib/classify";
import type { BidState } from "@/lib/collect-bids";
import { safeUrl } from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "외주 공고 · idea-miner" };

const PAGE_SIZE = 30;
const DEFAULT_WORK = "build"; // 아이디어 찾기에는 새로 만드는 일이 먼저

type Search = { q?: string; work?: string; topic?: string; status?: string; page?: string };

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function href(base: Search, patch: Search) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch })) if (v && !(k === "work" && v === DEFAULT_WORK)) p.set(k, v);
  const s = p.toString();
  return s ? `/bids?${s}` : "/bids";
}

export default async function BidsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = one(sp.q).replace(/[%_,()"\\]/g, " ").trim();
  const work = one(sp.work) === "all" || Object.hasOwn(WORK_LABEL, one(sp.work)) ? one(sp.work) : DEFAULT_WORK;
  const topic = Object.hasOwn(TOPICS, one(sp.topic)) ? one(sp.topic) : "";
  const status = one(sp.status) === "all" ? "all" : ""; // 기본은 접수 중만
  const page = Math.max(1, Math.floor(Number(one(sp.page))) || 1);
  const now = new Date();

  let query = db()
    .from("bids")
    .select("id,title,agency,demand_org,budget,notice_at,close_at,url,work,topics", { count: "exact" })
    .or("notice_kind.is.null,notice_kind.not.like.*취소*")
    .order("notice_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (!status) {
    const since = new Date(now.getTime() - OPEN_DAYS_WITHOUT_CLOSE * 86_400_000).toISOString();
    query = query.or(`close_at.gt.${now.toISOString()},and(close_at.is.null,notice_at.gt.${since})`);
  }
  if (work !== "all") query = query.eq("work", work);
  if (topic) query = query.contains("topics", [topic]);
  if (q) query = query.or(`title.ilike.%${q}%,agency.ilike.%${q}%,demand_org.ilike.%${q}%`);

  const [list, facets, last] = await Promise.all([
    query,
    db().rpc("bid_facets", { open_only: !status, only_work: work === "all" ? null : work, only_topic: topic || null, q: q || null }),
    db().from("crawl_state").select("value").eq("key", "bids").maybeSingle(),
  ]);
  // PGRST103 = 마지막 쪽을 넘어간 주소
  if (list.error && list.error.code !== "PGRST103") throw list.error;
  if (facets.error) throw facets.error;

  const rows = (list.data ?? []) as Pick<
    BidRow,
    "id" | "title" | "agency" | "demand_org" | "budget" | "notice_at" | "close_at" | "url" | "work" | "topics"
  >[];
  const count = list.count ?? 0;
  const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const counts = (facets.data ?? []) as { facet: string; name: string; cnt: number }[];
  const workCount = (w: string) => counts.filter((c) => c.facet === "work" && (w === "all" || c.name === w)).reduce((s, c) => s + Number(c.cnt), 0);
  const topics = counts.filter((c) => c.facet === "topic").sort((a, b) => Number(b.cnt) - Number(a.cnt));
  const run = last.data?.value as BidState | undefined;
  const base: Search = { q, work, topic, status };

  return (
    <Page>
      <PageTitle title="외주 공고" count={`${count.toLocaleString()}건`}>
        나라장터에 올라온 소프트웨어 용역입니다. 누르면 공고 원문이 열립니다.
      </PageTitle>
      <div className="mt-4 space-y-3">
        <SearchForm action="/bids" q={q} placeholder="공고명·기관 검색" hidden={{ work: work === DEFAULT_WORK ? "" : work, topic, status }} />
        <ChipRow label="일 종류">
          {[...Object.keys(WORK_LABEL), "all"].map((w) => (
            <Chip key={w} href={href(base, { work: w })} on={work === w} count={workCount(w)}>
              {w === "all" ? "전체" : WORK_LABEL[w as Work]}
            </Chip>
          ))}
        </ChipRow>
        <div className="flex gap-2">
          <FilterSelect
            label="분야"
            value={topic}
            options={[
              { value: "", label: "모든 분야", href: href(base, { topic: "" }) },
              ...(topic && !topics.some((t) => t.name === topic) ? [{ name: topic, cnt: 0 }] : []).concat(topics).map((t) => ({
                value: t.name,
                label: `${t.name} (${Number(t.cnt).toLocaleString()})`,
                href: href(base, { topic: t.name }),
              })),
            ]}
          />
          <FilterSelect
            label="접수 상태"
            value={status}
            options={[
              { value: "", label: "접수 중", href: href(base, { status: "" }) },
              { value: "all", label: "지난 공고 포함", href: href(base, { status: "all" }) },
            ]}
          />
        </div>
      </div>

      <ul className={`mt-2 ${LIST}`}>
        {rows.map((b) => {
          const closed = b.close_at !== null && Date.parse(b.close_at) <= now.getTime();
          return (
            <li key={b.id}>
              <a href={safeUrl(b.url ?? "")} target="_blank" rel="noopener noreferrer" className={ROW}>
                <span className="block leading-snug font-medium break-words">{b.title}</span>
                <span className="mt-1 block text-sm">
                  <span className="font-semibold">{formatWon(b.budget)}</span>
                  <span className="text-muted">
                    {" · "}
                    {b.close_at ? (closed ? "마감됨" : `${formatDateTime(b.close_at)} 마감`) : "마감일은 공고에서 확인"}
                  </span>
                </span>
                <span className="mt-1 block text-xs text-muted">
                  {[b.demand_org ?? b.agency, b.notice_at && `${formatDate(b.notice_at)} 게시`, work === "all" && WORK_LABEL[b.work]].filter(Boolean).join(" · ")}
                </span>
                {b.topics.length > 0 && <span className="mt-1 block text-xs text-accent">{b.topics.join(" · ")}</span>}
              </a>
            </li>
          );
        })}
      </ul>
      {rows.length === 0 && (
        <Empty action={q || topic ? { href: href({ work, status }, {}), label: "조건 지우기" } : undefined}>{run ? "조건에 맞는 공고가 없습니다." : "아직 수집한 공고가 없습니다."}</Empty>
      )}

      <Pager page={page} lastPage={lastPage} href={(n) => href(base, { page: String(n) })} />

      <p className="mt-8 text-center text-xs text-muted">
        {run && `마지막 자동 수집 ${formatDateTime(run.at)} · ${formatDate(run.coveredFrom)} 이후 공고 · `}자료: 조달청 나라장터
      </p>
    </Page>
  );
}
