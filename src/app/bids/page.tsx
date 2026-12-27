import type { Metadata } from "next";
import { BID_COLUMNS, BidItem, type BidItemRow } from "@/components/bid-item";
import { FilterSelect } from "@/components/filter-select";
import { IntroPanel } from "@/components/intro-panel";
import { ResultList } from "@/components/result-list";
import { StartExample } from "@/components/start-example";
import { Chip, ChipRow, Page, PageTitle, SearchForm } from "@/components/ui";
import { OPEN_DAYS_WITHOUT_CLOSE, WORK_LABEL, type Work } from "@/lib/bids";
import { TOPICS } from "@/lib/classify";
import type { BidState } from "@/lib/collect-bids";
import { db } from "@/lib/db";
import { START_EXAMPLES } from "@/lib/examples";
import { formatDate, formatDateTime } from "@/lib/format";
import type { TipId } from "@/lib/help";
import { to } from "@/lib/routes";
import { hrefMaker, likePattern, one, pageOf, pickKey, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "외주 공고 · idea-miner" };

const PAGE_SIZE = 30;
const DEFAULT_WORK = "build"; // 아이디어 찾기에는 새로 만드는 일이 먼저

const WORK_HELP: Record<string, TipId> = { build: "build", maintain: "maintain", plan: "plan" };

export default async function BidsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const q = one(sp.q);
  const pattern = likePattern(q);
  const work = pickKey(sp.work, { ...WORK_LABEL, all: "" }, DEFAULT_WORK);
  const topic = pickKey(sp.topic, TOPICS, "");
  const status = one(sp.status) === "all" ? "all" : ""; // 기본은 접수 중만
  const sort = one(sp.sort) === "new" ? "new" : "deadline"; // 기본은 마감 가까운 순
  const savedOnly = one(sp.saved) === "1";
  const page = pageOf(sp.page);
  const now = new Date();

  let query = db()
    .from("bids")
    .select(savedOnly ? `${BID_COLUMNS},saved_bids!inner(bid_id)` : `${BID_COLUMNS},saved_bids(bid_id)`, { count: "exact" })
    .or("notice_kind.is.null,notice_kind.not.like.*취소*");
  if (sort === "deadline") {
    query = query.order("close_at", { ascending: true, nullsFirst: false }).order("notice_at", { ascending: false, nullsFirst: false });
  } else {
    query = query.order("notice_at", { ascending: false, nullsFirst: false }).order("id", { ascending: false });
  }
  query = query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (!status) {
    const since = new Date(now.getTime() - OPEN_DAYS_WITHOUT_CLOSE * 86_400_000).toISOString();
    query = query.or(`close_at.gt.${now.toISOString()},and(close_at.is.null,notice_at.gt.${since})`);
  }
  if (work !== "all") query = query.eq("work", work);
  if (topic) query = query.contains("topics", [topic]);
  if (pattern) query = query.or(`title.ilike.%${pattern}%,agency.ilike.%${pattern}%,demand_org.ilike.%${pattern}%`);

  const [list, facets, last] = await Promise.all([
    query,
    db().rpc("bid_facets", { open_only: !status, only_work: work === "all" ? null : work, only_topic: topic || null, q: pattern || null }),
    db().from("crawl_state").select("value").eq("key", "bids").maybeSingle(),
  ]);
  // PGRST103 = 마지막 쪽을 넘어간 주소
  if (list.error && list.error.code !== "PGRST103") throw list.error;
  if (facets.error) throw facets.error;

  const rows = (list.data ?? []) as unknown as (BidItemRow & { saved_bids: { bid_id: string } | null })[];
  const count = list.count ?? 0;
  const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
  // 관심 표시한 것이 정말 없는지, 다른 조건에 가려졌는지 가려서 안내한다
  const savedCount = savedOnly && count === 0 ? ((await db().from("saved_bids").select("bid_id", { count: "exact", head: true })).count ?? 0) : null;
  const showAll = work === "all" && status === "all";
  const start =
    savedCount === 0
      ? { href: to("bids"), label: "신청할 수 있는 외주 보기" }
      : !savedOnly && !q && !topic && count === 0
        ? showAll
          ? { href: to("contests"), label: "공모전부터 보기" }
          : { href: to("bids", { work: "all", status: "all" }), label: "지난 공고까지 모두 보기" }
        : null;
  const counts = (facets.data ?? []) as { facet: string; name: string; cnt: number }[];
  const workCount = (w: string) => counts.filter((c) => c.facet === "work" && (w === "all" || c.name === w)).reduce((s, c) => s + Number(c.cnt), 0);
  const topics = counts.filter((c) => c.facet === "topic").sort((a, b) => Number(b.cnt) - Number(a.cnt));
  const run = last.data?.value as BidState | undefined;
  const href = hrefMaker("/bids", { q, work, topic, status, sort, saved: savedOnly ? "1" : "" }, { work: DEFAULT_WORK, sort: "deadline" });

  return (
    <Page>
      <PageTitle title="외주 공고" guide="bids" count={`${count.toLocaleString()}건`}>
        제목을 누르면 원래 공고가 열립니다. 마감이 가까운 순서로 정렬됩니다.
      </PageTitle>
      <IntroPanel />
      <div className="mt-4 space-y-3">
        <SearchForm
          action="/bids"
          q={q}
          placeholder="공고명·기관 검색"
          hidden={{ work: work === DEFAULT_WORK ? "" : work, topic, status, sort: sort === "deadline" ? "" : sort, saved: savedOnly ? "1" : "" }}
        />
        <ChipRow label="일 종류">
          {[...Object.keys(WORK_LABEL), "all"].map((w) => (
            <Chip key={w} href={href({ work: w })} on={work === w} count={workCount(w)} help={WORK_HELP[w]}>
              {w === "all" ? "전체" : WORK_LABEL[w as Work]}
            </Chip>
          ))}
          <Chip href={href({ saved: savedOnly ? "" : "1" })} on={savedOnly}>
            ★ 관심만
          </Chip>
        </ChipRow>
        <div className="flex flex-wrap gap-2">
          <FilterSelect
            label="분야"
            value={topic}
            options={[
              { value: "", label: "모든 분야", href: href({ topic: "" }) },
              ...(topic && !topics.some((t) => t.name === topic) ? [{ name: topic, cnt: 0 }] : []).concat(topics).map((t) => ({
                value: t.name,
                label: `${t.name} (${Number(t.cnt).toLocaleString()})`,
                href: href({ topic: t.name }),
              })),
            ]}
          />
          <FilterSelect
            label="접수 상태"
            value={status}
            options={[
              { value: "", label: "접수 중", href: href({ status: "" }) },
              { value: "all", label: "지난 공고 포함", href: href({ status: "all" }) },
            ]}
          />
          <FilterSelect
            label="정렬"
            value={sort}
            options={[
              { value: "deadline", label: "마감 가까운 순", href: href({ sort: "deadline" }) },
              { value: "new", label: "최근 게시순", href: href({ sort: "new" }) },
            ]}
          />
        </div>
      </div>

      <ResultList
        rows={rows}
        render={(b) => <BidItem key={b.id} bid={b} saved={savedOnly || b.saved_bids !== null} now={now} showWork={work === "all"} />}
        start={start && <StartExample example={START_EXAMPLES.bids} action={start} help="bids" />}
        empty={savedOnly ? "고른 조건에 맞는 관심 공고가 없습니다." : run ? "조건에 맞는 공고가 없습니다." : "아직 수집한 공고가 없습니다."}
        resetHref={savedOnly && !(showAll && !q && !topic) ? to("bids", { saved: 1, work: "all", status: "all" }) : q || topic ? href({ q: "", topic: "" }) : undefined}
        page={page}
        lastPage={lastPage}
        href={href}
      />

      <p className="mt-8 text-center text-xs text-muted">
        {run && `마지막 자동 수집 ${formatDateTime(run.at)} · ${formatDate(run.coveredFrom)} 이후 공고 · `}자료: 조달청 나라장터
      </p>
    </Page>
  );
}
