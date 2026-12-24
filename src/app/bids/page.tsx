import type { Metadata } from "next";
import Link from "next/link";
import { OPEN_DAYS_WITHOUT_CLOSE, WORK_LABEL, formatWon, type BidRow, type Work } from "@/lib/bids";
import { TOPICS } from "@/lib/classify";
import type { BidState } from "@/lib/collect-bids";
import { safeUrl } from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "외주 공고 · idea-miner" };

const PAGE_SIZE = 30;
const DEFAULT_WORK = "build"; // 아이디어 찾기에는 새로 만드는 일이 먼저
const CHIP = "shrink-0 rounded-full px-3 py-1";
const CHIP_ON = "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900";
const CHIP_OFF = "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300";
const PAGER = "rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700";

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
    <main className="mx-auto w-full max-w-3xl px-4 pb-16">
      <header className="z-10 -mx-4 border-b border-zinc-200 bg-background/95 px-4 pt-4 pb-3 backdrop-blur sm:sticky sm:top-0 dark:border-zinc-800">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="text-lg font-bold">
            외주 공고 <span className="text-xs font-normal text-zinc-500">나라장터 소프트웨어 용역</span>
          </h1>
          <Link href="/" className="shrink-0 text-sm font-semibold text-blue-600 dark:text-blue-400">
            ← idea-miner
          </Link>
        </div>
        <form action="/bids" className="mt-3 flex gap-2">
          {work !== DEFAULT_WORK && <input type="hidden" name="work" value={work} />}
          {topic && <input type="hidden" name="topic" value={topic} />}
          {status && <input type="hidden" name="status" value={status} />}
          <input
            key={q}
            name="q"
            defaultValue={q}
            aria-label="공고명·기관 검색"
            placeholder="공고명·기관 검색"
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button className="shrink-0 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">검색</button>
        </form>
        <nav aria-label="일 종류" className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          {[...Object.keys(WORK_LABEL), "all"].map((w) => (
            <Link key={w} href={href(base, { work: w })} aria-current={work === w || undefined} className={`${CHIP} ${work === w ? CHIP_ON : CHIP_OFF}`}>
              {w === "all" ? "전체" : WORK_LABEL[w as Work]} <span className="opacity-60">{workCount(w).toLocaleString()}</span>
            </Link>
          ))}
        </nav>
        <nav aria-label="분야" className="mt-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          <Link href={href(base, { topic: "" })} aria-current={!topic || undefined} className={`${CHIP} ${!topic ? CHIP_ON : CHIP_OFF}`}>
            전체 분야
          </Link>
          {topics.map((t) => (
            <Link
              key={t.name}
              href={href(base, { topic: t.name })}
              aria-current={topic === t.name || undefined}
              className={`${CHIP} ${topic === t.name ? CHIP_ON : CHIP_OFF}`}
            >
              {t.name} <span className="opacity-60">{Number(t.cnt).toLocaleString()}</span>
            </Link>
          ))}
        </nav>
      </header>

      <div className="mt-3 flex items-baseline justify-between text-sm text-zinc-500">
        <span>{count.toLocaleString()}건</span>
        <span className="flex gap-3">
          <Link href={href(base, { status: "" })} aria-current={!status || undefined} className={!status ? "font-semibold text-foreground" : ""}>
            접수 중
          </Link>
          <Link href={href(base, { status: "all" })} aria-current={status === "all" || undefined} className={status ? "font-semibold text-foreground" : ""}>
            지난 공고 포함
          </Link>
        </span>
      </div>

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map((b) => {
          const closed = b.close_at !== null && Date.parse(b.close_at) <= now.getTime();
          return (
            <li key={b.id}>
              <a href={safeUrl(b.url ?? "")} target="_blank" rel="noopener noreferrer" className="block py-3">
                <span className="block leading-snug font-medium break-words">{b.title}</span>
                <span className="mt-1 block text-sm">
                  <span className="font-semibold">{formatWon(b.budget)}</span>
                  <span className="text-zinc-500">
                    {" · "}
                    {b.close_at ? (closed ? "마감됨" : `${formatDateTime(b.close_at)} 마감`) : "마감일은 공고에서 확인"}
                  </span>
                </span>
                <span className="mt-1 block text-xs text-zinc-500">
                  {[b.demand_org ?? b.agency, b.notice_at && `${formatDate(b.notice_at)} 게시`, work === "all" && WORK_LABEL[b.work]].filter(Boolean).join(" · ")}
                </span>
                {b.topics.length > 0 && <span className="mt-1 block text-xs text-blue-600/80 dark:text-blue-400/80">{b.topics.join(" · ")}</span>}
              </a>
            </li>
          );
        })}
        {rows.length === 0 && (
          <li className="py-10 text-center text-sm text-zinc-500">{run ? "조건에 맞는 공고가 없습니다." : "아직 수집한 공고가 없습니다."}</li>
        )}
      </ul>

      {lastPage > 1 && (
        <nav aria-label="페이지" className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={href(base, { page: String(Math.min(page - 1, lastPage)) })} className={PAGER}>
              ← 이전
            </Link>
          ) : (
            <span />
          )}
          <span className="text-zinc-500">
            {page} / {lastPage}
          </span>
          {page < lastPage ? (
            <Link href={href(base, { page: String(page + 1) })} className={PAGER}>
              다음 →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <p className="mt-8 text-center text-xs text-zinc-400">
        {run && `마지막 자동 수집 ${formatDateTime(run.at)} · ${formatDate(run.coveredFrom)} 이후 공고 · `}자료: 조달청 나라장터
      </p>
    </main>
  );
}
