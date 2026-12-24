import type { Metadata } from "next";
import Link from "next/link";
import {
  ELIGIBLE_LABEL,
  INTEREST_LABEL,
  SOURCE_LABEL,
  dDayLabel,
  isEligible,
  mergeContests,
  safeUrl,
  type ContestRow,
  type Eligible,
  type Interest,
  type MergedContest,
  type Source,
} from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "공모전 · idea-miner" };

const PAGE_SIZE = 30;
const CHIP = "shrink-0 rounded-full px-3 py-1";
const CHIP_ON = "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900";
const CHIP_OFF = "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300";

type Param = "q" | "interest" | "target" | "source" | "sort" | "page";
type Search = Partial<Record<Param, string>>;

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function href(base: Search, patch: Search) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `/contests?${s}` : "/contests";
}

function dDayColor(d: number | null): string {
  if (d !== null && d <= 3) return "text-red-600 dark:text-red-400";
  if (d !== null && d <= 7) return "text-amber-700 dark:text-amber-400";
  return "text-zinc-500";
}

export default async function ContestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = one(sp.q);
  const interest = Object.hasOwn(INTEREST_LABEL, one(sp.interest)) ? (one(sp.interest) as Interest) : "";
  const target = Object.hasOwn(ELIGIBLE_LABEL, one(sp.target)) ? (one(sp.target) as Eligible) : "";
  const source = Object.hasOwn(SOURCE_LABEL, one(sp.source)) ? (one(sp.source) as Source) : "";
  const sort = one(sp.sort) === "new" ? "new" : "";
  const page = Math.max(1, Math.floor(Number(one(sp.page))) || 1);

  // 접수 중인 공모전은 수백 건이라 한 번에 읽고 여기서 거른다 (칩에 붙는 건수도 같이 계산)
  const [open, last] = await Promise.all([
    db()
      .from("contests_open")
      .select("id,source,title,host,interests,target,start_date,end_date,url,first_seen_at,d_day,prize_first,prize_total")
      .order("end_date", { ascending: true, nullsFirst: false })
      .order("id", { ascending: false })
      .limit(1000),
    db().from("contest_crawl_runs").select("started_at").order("id", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (open.error) throw open.error;

  const all = mergeContests((open.data ?? []) as ContestRow[]);
  const inSource = (c: MergedContest, s: Source) => c.source === s || c.others.some((o) => o.source === s);
  const needle = q.toLowerCase();
  const matchQ = (c: MergedContest) => !needle || [c.title, c.host ?? "", ...c.others.map((o) => o.title)].join(" ").toLowerCase().includes(needle);
  const matchInterest = (c: MergedContest) => !interest || c.interests.includes(interest);
  const matchTarget = (c: MergedContest) => !target || isEligible(c.target, target);
  const matchSource = (c: MergedContest) => !source || inSource(c, source);

  const forInterest = all.filter((c) => matchQ(c) && matchSource(c) && matchTarget(c));
  const forTarget = all.filter((c) => matchQ(c) && matchSource(c) && matchInterest(c));
  const forSource = all.filter((c) => matchQ(c) && matchInterest(c) && matchTarget(c));
  const found = forInterest.filter(matchInterest);
  if (sort === "new") found.sort((a, b) => b.first_seen_at.localeCompare(a.first_seen_at) || b.id - a.id);

  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const current = Math.min(page, lastPage);
  const rows = found.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const base: Search = { q, interest, target, source, sort };
  const filtered = Boolean(q || interest || target || source);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16">
      <header className="z-10 -mx-4 sm:sticky sm:top-0 border-b border-zinc-200 bg-background/95 px-4 pt-4 pb-3 backdrop-blur dark:border-zinc-800">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="text-lg font-bold">
            공모전 <span className="text-xs font-normal text-zinc-500">접수 중 {all.length.toLocaleString()}건</span>
          </h1>
          <Link href="/" className="text-sm font-semibold text-blue-600 dark:text-blue-400">
            ← idea-miner
          </Link>
        </div>
        <form action="/contests" className="mt-3 flex gap-2">
          {interest && <input type="hidden" name="interest" value={interest} />}
          {target && <input type="hidden" name="target" value={target} />}
          {source && <input type="hidden" name="source" value={source} />}
          {sort && <input type="hidden" name="sort" value={sort} />}
          <input
            key={q}
            name="q"
            defaultValue={q}
            aria-label="제목·주최 검색"
            placeholder="제목·주최 검색"
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button className="shrink-0 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
            검색
          </button>
        </form>
        <nav aria-label="분야" className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          <Link href={href(base, { interest: "" })} aria-current={!interest || undefined} className={`${CHIP} ${!interest ? CHIP_ON : CHIP_OFF}`}>
            전체 분야
          </Link>
          {(Object.keys(INTEREST_LABEL) as Interest[]).map((k) => (
            <Link
              key={k}
              href={href(base, { interest: k })}
              aria-current={interest === k || undefined}
              className={`${CHIP} ${interest === k ? CHIP_ON : CHIP_OFF}`}
            >
              {INTEREST_LABEL[k]} <span className="opacity-60">{forInterest.filter((c) => c.interests.includes(k)).length}</span>
            </Link>
          ))}
        </nav>
        <nav aria-label="자격요건" className="mt-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          <Link href={href(base, { target: "" })} aria-current={!target || undefined} className={`${CHIP} ${!target ? CHIP_ON : CHIP_OFF}`}>
            전체 자격
          </Link>
          {(Object.keys(ELIGIBLE_LABEL) as Eligible[]).map((k) => (
            <Link
              key={k}
              href={href(base, { target: k })}
              aria-current={target === k || undefined}
              className={`${CHIP} ${target === k ? CHIP_ON : CHIP_OFF}`}
            >
              {ELIGIBLE_LABEL[k]} <span className="opacity-60">{forTarget.filter((c) => isEligible(c.target, k)).length}</span>
            </Link>
          ))}
        </nav>
        <nav aria-label="사이트" className="mt-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          <Link href={href(base, { source: "" })} aria-current={!source || undefined} className={`${CHIP} ${!source ? CHIP_ON : CHIP_OFF}`}>
            전체 사이트
          </Link>
          {(Object.keys(SOURCE_LABEL) as Source[])
            .filter((k) => source === k || all.some((c) => inSource(c, k)))
            .map((k) => (
              <Link
                key={k}
                href={href(base, { source: k })}
                aria-current={source === k || undefined}
                className={`${CHIP} ${source === k ? CHIP_ON : CHIP_OFF}`}
              >
                {SOURCE_LABEL[k]} <span className="opacity-60">{forSource.filter((c) => inSource(c, k)).length}</span>
              </Link>
            ))}
        </nav>
      </header>

      <div className="mt-3 flex items-baseline justify-between text-sm text-zinc-500">
        <span>
          {filtered ? `검색 결과 ${found.length.toLocaleString()}건` : ""}
          {target && target !== "open" ? " (제한 없음 포함)" : ""}
        </span>
        <span className="flex gap-3">
          <Link href={href(base, { sort: "" })} aria-current={!sort || undefined} className={!sort ? "font-semibold text-foreground" : ""}>
            마감 임박순
          </Link>
          <Link href={href(base, { sort: "new" })} aria-current={sort === "new" || undefined} className={sort ? "font-semibold text-foreground" : ""}>
            최근 등록순
          </Link>
        </span>
      </div>

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map((c) => (
          <li key={c.id}>
            <a href={safeUrl(c.url)} target="_blank" rel="noopener noreferrer" className="flex gap-3 py-3">
              <span className={`w-16 shrink-0 pt-0.5 text-sm font-semibold tabular-nums ${dDayColor(c.d_day)}`}>{dDayLabel(c.d_day)}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-snug break-words">{c.title}</span>
                <span className="mt-1 block text-xs text-zinc-500">
                  {[c.host, c.end_date && `${c.end_date.replaceAll("-", ".")} 마감`, SOURCE_LABEL[c.source as Source] ?? c.source]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {(c.prize_first || c.prize_total) && (
                  <span className="mt-1 block text-sm">
                    {c.prize_first && <span className="font-semibold">1등 {c.prize_first}</span>}
                    {c.prize_first && c.prize_total && <span className="text-zinc-400"> · </span>}
                    {c.prize_total && <span className="text-zinc-600 dark:text-zinc-400">총상금 {c.prize_total}</span>}
                  </span>
                )}
                {c.target && <span className="mt-1 block text-xs text-zinc-600 dark:text-zinc-400">자격 {c.target}</span>}
                {c.interests.length > 0 && (
                  <span className="mt-1 block text-xs text-blue-600/80 dark:text-blue-400/80">
                    {c.interests.map((i) => INTEREST_LABEL[i as Interest] ?? i).join(" · ")}
                  </span>
                )}
              </span>
            </a>
            {c.others.length > 0 && (
              <p className="-mt-2 pb-3 pl-19 text-xs text-zinc-500">
                같은 공모전{" "}
                {c.others.map((o) => (
                  <a key={o.id} href={safeUrl(o.url)} title={o.title} target="_blank" rel="noopener noreferrer" className="mr-2 inline-block py-1 underline">
                    {SOURCE_LABEL[o.source as Source] ?? o.source} ↗
                  </a>
                ))}
              </p>
            )}
          </li>
        ))}
        {rows.length === 0 && (
          <li className="py-10 text-center text-sm text-zinc-500">
            {filtered ? "조건에 맞는 공모전이 없습니다." : "접수 중인 공모전이 없습니다."}
            {filtered && (
              <Link href={href({ sort }, {})} className="mt-2 block font-semibold text-blue-600 dark:text-blue-400">
                조건 지우기
              </Link>
            )}
          </li>
        )}
      </ul>

      {lastPage > 1 && (
        <nav aria-label="페이지" className="mt-6 flex items-center justify-between text-sm">
          {current > 1 ? (
            <Link href={href(base, { page: String(current - 1) })} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
              ← 이전
            </Link>
          ) : (
            <span />
          )}
          <span className="text-zinc-500">
            {current} / {lastPage}
          </span>
          {current < lastPage ? (
            <Link href={href(base, { page: String(current + 1) })} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
              다음 →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      {last.data?.started_at && (
        <p className="mt-8 text-center text-xs text-zinc-400">마지막 자동 수집 {formatDateTime(last.data.started_at)}</p>
      )}
    </main>
  );
}
