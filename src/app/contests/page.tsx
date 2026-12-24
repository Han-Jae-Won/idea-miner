import type { Metadata } from "next";
import { FilterSelect } from "@/components/filter-select";
import { Chip, ChipRow, Empty, LIST, Page, PageTitle, Pager, ROW, SearchForm } from "@/components/ui";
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
  return "text-muted";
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
    <Page>
      <PageTitle title="공모전" count={filtered ? `${found.length.toLocaleString()}건 (접수 중 ${all.length.toLocaleString()}건)` : `접수 중 ${all.length.toLocaleString()}건`}>
        {target && target !== "open" ? "자격 제한이 없는 공모전도 함께 나옵니다." : undefined}
      </PageTitle>
      <div className="mt-4 space-y-3">
        <SearchForm action="/contests" q={q} placeholder="제목·주최 검색" hidden={{ interest, target, source, sort }} />
        <ChipRow label="분야">
          <Chip href={href(base, { interest: "" })} on={!interest}>
            전체 분야
          </Chip>
          {(Object.keys(INTEREST_LABEL) as Interest[]).map((k) => (
            <Chip key={k} href={href(base, { interest: k })} on={interest === k} count={forInterest.filter((c) => c.interests.includes(k)).length}>
              {INTEREST_LABEL[k]}
            </Chip>
          ))}
        </ChipRow>
        <div className="flex gap-2">
          <FilterSelect
            label="자격요건"
            value={target}
            options={[
              { value: "", label: "모든 자격", href: href(base, { target: "" }) },
              ...(Object.keys(ELIGIBLE_LABEL) as Eligible[]).map((k) => ({
                value: k,
                label: `${ELIGIBLE_LABEL[k]} (${forTarget.filter((c) => isEligible(c.target, k)).length})`,
                href: href(base, { target: k }),
              })),
            ]}
          />
          <FilterSelect
            label="사이트"
            value={source}
            options={[
              { value: "", label: "모든 사이트", href: href(base, { source: "" }) },
              ...(Object.keys(SOURCE_LABEL) as Source[])
                .filter((k) => source === k || all.some((c) => inSource(c, k)))
                .map((k) => ({
                  value: k,
                  label: `${SOURCE_LABEL[k]} (${forSource.filter((c) => inSource(c, k)).length})`,
                  href: href(base, { source: k }),
                })),
            ]}
          />
          <FilterSelect
            label="정렬"
            value={sort}
            options={[
              { value: "", label: "마감 임박순", href: href(base, { sort: "" }) },
              { value: "new", label: "최근 등록순", href: href(base, { sort: "new" }) },
            ]}
          />
        </div>
      </div>

      <ul className={`mt-2 ${LIST}`}>
        {rows.map((c) => (
          <li key={c.id}>
            <a href={safeUrl(c.url)} target="_blank" rel="noopener noreferrer" className={ROW}>
              <span className="flex gap-3">
                <span className={`w-16 shrink-0 pt-0.5 text-sm font-semibold tabular-nums ${dDayColor(c.d_day)}`}>{dDayLabel(c.d_day)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug break-words">{c.title}</span>
                  <span className="mt-1 block text-xs text-muted">
                    {[c.host, c.end_date && `${c.end_date.replaceAll("-", ".")} 마감`, SOURCE_LABEL[c.source as Source] ?? c.source]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {(c.prize_first || c.prize_total) && (
                    <span className="mt-1 block text-sm">
                      {c.prize_first && <span className="font-semibold">1등 {c.prize_first}</span>}
                      {c.prize_first && c.prize_total && <span className="text-muted"> · </span>}
                      {c.prize_total && <span className="text-soft">총상금 {c.prize_total}</span>}
                    </span>
                  )}
                  {c.target && <span className="mt-1 block text-xs text-soft">자격 {c.target}</span>}
                  {c.interests.length > 0 && (
                    <span className="mt-1 block text-xs text-accent">
                      {c.interests.map((i) => INTEREST_LABEL[i as Interest] ?? i).join(" · ")}
                    </span>
                  )}
                </span>
              </span>
            </a>
            {c.others.length > 0 && (
              <p className="-mt-2 pb-3 pl-19 text-xs text-muted">
                같은 공모전{" "}
                {c.others.map((o) => (
                  <a key={o.id} href={safeUrl(o.url)} title={o.title} target="_blank" rel="noopener noreferrer" className="mr-2 inline-block py-1.5 underline">
                    {SOURCE_LABEL[o.source as Source] ?? o.source} ↗
                  </a>
                ))}
              </p>
            )}
          </li>
        ))}
      </ul>
      {rows.length === 0 && (
        <Empty action={filtered ? { href: href({ sort }, {}), label: "조건 지우기" } : undefined}>
          {filtered ? "조건에 맞는 공모전이 없습니다." : "접수 중인 공모전이 없습니다."}
        </Empty>
      )}

      <Pager page={current} lastPage={lastPage} href={(n) => href(base, { page: String(n) })} />

      {last.data?.started_at && (
        <p className="mt-8 text-center text-xs text-muted">마지막 자동 수집 {formatDateTime(last.data.started_at)}</p>
      )}
    </Page>
  );
}
