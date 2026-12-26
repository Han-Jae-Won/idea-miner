import type { Metadata } from "next";
import Link from "next/link";
import { DeadlineBadge } from "@/components/deadline-badge";
import { Guide } from "@/components/guide";
import { HelpTip } from "@/components/help-tip";
import { LINK, Page, PRIMARY, SECONDARY, SearchForm } from "@/components/ui";
import { daysLeft, type ContestRow } from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "idea-miner" };

/** 홈 = Linear 스타일 컨트롤 센터: 통합 검색, 핵심 카드 3개, 빠른 실행 버튼만 둔다 */
export const dynamic = "force-dynamic";

export default async function Home() {
  const now = new Date();
  const kstToday = new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
  const todayStart = new Date(Date.parse(kstToday) - 9 * 3_600_000).toISOString();

  const empty = { data: null, error: null, count: null };
  const [saved, newContests, newBids, ideas, last] = await Promise.all([
    db()
      .from("saved_contests")
      .select("contests!inner(id,source,title,host,interests,target,start_date,end_date,url,first_seen_at,prize_first,prize_total)")
      .limit(1000),
    db().from("contests_open").select("id", { count: "exact", head: true }).gte("first_seen_at", todayStart),
    db().from("bids").select("id", { count: "exact", head: true }).gte("notice_at", todayStart),
    db().from("ideas").select("id,body,created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(1),
    db().from("crawl_state").select("value").eq("key", "last_incremental").maybeSingle(),
  ]).catch(() => [empty, empty, empty, empty, empty] as const);

  const urgent = ((saved.data ?? []) as unknown as { contests: Omit<ContestRow, "d_day"> }[])
    .map(({ contests: c }) => ({ ...c, d_day: daysLeft(c.end_date, now) }))
    .filter((c) => c.d_day !== null && c.d_day >= 0 && c.d_day <= 7)
    .sort((a, b) => (a.d_day ?? 99) - (b.d_day ?? 99));

  const newContestCount = newContests.error ? 0 : (newContests.count ?? 0);
  const newBidCount = newBids.error ? 0 : (newBids.count ?? 0);
  const ideaRows = ideas.error ? [] : ((ideas.data ?? []) as { id: number; body: string }[]);
  const ideaCount = ideas.error ? 0 : (ideas.count ?? ideaRows.length);
  const lastRun = (last.data?.value as { at?: string } | undefined) ?? undefined;

  return (
    <Page>
      <div>
        <Guide id="home">
          <h1 className="text-[22px] font-bold">아이디어 발굴기</h1>
        </Guide>
        {lastRun?.at && <p className="text-sm text-muted">마지막 새로 가져오기 {formatDateTime(lastRun.at)}</p>}
      </div>

      <div className="mt-4">
        <SearchForm action="/search" q="" placeholder="외주 공고·노려볼 분야·불편·프롬프트 통합 검색" hidden={{}} />
      </div>

      {/* 핵심 카드 3개 */}
      <section aria-label="핵심 요약" className="mt-6 grid gap-3 sm:grid-cols-3">
        <Link href="/contests" className="flex flex-col justify-between rounded-xl border border-line p-4 transition-colors hover:bg-surface">
          <div>
            <p className="text-xs font-semibold text-muted">곧 끝나는 공모</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{urgent.length}건</p>
          </div>
          <div className="mt-3 text-xs text-muted">
            {urgent[0] ? (
              <span className="flex flex-col gap-1">
                <DeadlineBadge dDay={urgent[0].d_day} compact />
                <span className="line-clamp-1 font-medium text-foreground">{urgent[0].title}</span>
              </span>
            ) : (
              "일주일 안에 끝나는 관심 공모 없음"
            )}
          </div>
        </Link>

        <Link
          href={newContestCount > 0 ? "/contests?sort=new" : "/bids"}
          className="flex flex-col justify-between rounded-xl border border-line p-4 transition-colors hover:bg-surface"
        >
          <div>
            <p className="text-xs font-semibold text-muted">오늘 새 공고</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{(newContestCount + newBidCount).toLocaleString()}건</p>
          </div>
          <p className="mt-3 text-xs text-muted">
            공모 {newContestCount.toLocaleString()}건 · 외주 {newBidCount.toLocaleString()}건
          </p>
        </Link>

        <Link
          href={ideaRows[0] ? `/ideas/${ideaRows[0].id}` : "/ideas"}
          className="flex flex-col justify-between rounded-xl border border-line p-4 transition-colors hover:bg-surface"
        >
          <div>
            <p className="text-xs font-semibold text-muted">내 아이디어</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{ideaCount.toLocaleString()}개</p>
          </div>
          <p className="mt-3 line-clamp-1 text-xs text-muted">{ideaRows[0]?.body ?? "첫 아이디어를 적어 보세요"}</p>
        </Link>
      </section>

      {/* 빠른 실행 버튼 */}
      <h2 className="mt-7 text-lg font-bold">
        바로 가기 <HelpTip id="quick" />
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Link href="/contests" className={`${PRIMARY} min-h-14 text-base`}>
          공모 찾기
        </Link>
        <Link href="/bids" className={`${SECONDARY} min-h-14 text-base`}>
          외주 공고
        </Link>
        <Link href="/topics" className={`${SECONDARY} min-h-14 text-base`}>
          아이디어 뽑기
        </Link>
        <Link href="/prompt?mode=design" className={`${SECONDARY} min-h-14 text-base`}>
          AI에게 시킬 말
        </Link>
      </div>
      <Link href="/help" className={`mt-5 inline-flex min-h-11 items-center text-sm ${LINK}`}>
        모르는 게 있으면 도움말 보기 →
      </Link>
    </Page>
  );
}
