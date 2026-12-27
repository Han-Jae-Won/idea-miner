import type { Metadata } from "next";
import Link from "next/link";
import { ApplyNews } from "@/components/apply-news";
import { ContinueSection } from "@/components/continue-section";
import { DeadlineBadge } from "@/components/deadline-badge";
import { Guide } from "@/components/guide";
import { HelpTip } from "@/components/help-tip";
import { PamiNudge } from "@/components/pami-nudge";
import { TodoList } from "@/components/todo";
import { LINK, Page, PRIMARY, SECONDARY } from "@/components/ui";
import { daysLeft, mergeContests, type ContestRow } from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDateTime, kstToday } from "@/lib/format";
import { loadApplyNews } from "@/lib/news-data";
import type { PlanSource } from "@/lib/prep-plan";
import { HOME_QUICK_LINKS, to } from "@/lib/routes";

export const metadata: Metadata = { title: "idea-miner" };

/** 홈: 파미가 권하는 할 일 하나, 오늘 할 일(준비 일정 포함), 핵심 카드 3개, 공모·외주 소식, 이어서 보기, 바로 가기. 검색은 화면 맨 위의 빠른 찾기가 맡는다 */
export const dynamic = "force-dynamic";

export default async function Home() {
  const now = new Date();
  const todayStart = new Date(Date.parse(kstToday(now)) - 9 * 3_600_000).toISOString();

  const empty = { data: null, error: null, count: null };
  const [saved, savedBids, newContests, newBids, ideas, last, applyNews] = await Promise.all([
    db()
      .from("saved_contests")
      .select("contests!inner(id,source,title,host,interests,target,start_date,end_date,url,first_seen_at,prize_first,prize_total)")
      .limit(1000),
    db().from("saved_bids").select("bids!inner(id,title,close_at,notice_kind)").limit(1000),
    db().from("contests_open").select("id", { count: "exact", head: true }).gte("first_seen_at", todayStart),
    db().from("bids").select("id", { count: "exact", head: true }).gte("notice_at", todayStart),
    db().from("ideas").select("id,body,created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(1),
    db().from("crawl_state").select("value").eq("key", "last_incremental").maybeSingle(),
    loadApplyNews(now),
  ]).catch(() => [empty, empty, empty, empty, empty, empty, []] as const);

  // 여러 사이트에 올라온 같은 공모전은 목록처럼 한 건으로 본다
  const starred = mergeContests(
    ((saved.data ?? []) as unknown as { contests: Omit<ContestRow, "d_day"> }[])
      .map(({ contests: c }) => ({ ...c, d_day: daysLeft(c.end_date, now) }))
      .filter((c) => c.d_day === null || c.d_day >= 0)
      .sort((a, b) => (a.d_day ?? 999) - (b.d_day ?? 999)),
  );
  const urgent = starred.filter((c) => c.d_day !== null && c.d_day <= 7);
  const starredBids = ((savedBids.data ?? []) as unknown as { bids: { id: string; title: string; close_at: string | null; notice_kind: string | null } }[])
    .map((r) => r.bids)
    .filter((b) => !b.notice_kind?.includes("취소") && (!b.close_at || Date.parse(b.close_at) > now.getTime()));
  const planSources: PlanSource[] = [
    ...starred.map((c) => ({ kind: "contest" as const, ids: [c.id, ...c.others.map((o) => o.id)], title: c.title, deadline: c.end_date })),
    ...starredBids.map((b) => ({ kind: "bid" as const, ids: [b.id], title: b.title, deadline: b.close_at && kstToday(new Date(b.close_at)) })),
  ];

  const newContestCount = newContests.error ? 0 : (newContests.count ?? 0);
  const newBidCount = newBids.error ? 0 : (newBids.count ?? 0);
  const ideaRows = ideas.error ? [] : ((ideas.data ?? []) as { id: number; body: string }[]);
  const ideaCount = ideas.error ? 0 : (ideas.count ?? ideaRows.length);
  const lastRun = (last.data?.value as { at?: string } | undefined) ?? undefined;

  return (
    <Page>
      <div>
        <Guide id="home" auto={false}>
          <h1 className="text-[22px] font-bold">아이디어 발굴기</h1>
        </Guide>
        {lastRun?.at && <p className="text-sm text-muted">마지막 새로 가져오기 {formatDateTime(lastRun.at)}</p>}
      </div>

      <PamiNudge
        facts={{
          urgent: urgent.map(({ id, title, d_day }) => ({ id, title, d_day })),
          newContests: newContestCount,
          idea: ideaRows[0] ? { id: ideaRows[0].id, title: ideaRows[0].body.split("\n")[0] } : null,
        }}
      />
      <TodoList starred={planSources} />

      {/* 핵심 카드 3개 */}
      <section aria-label="핵심 요약" className="mt-6 grid gap-3 sm:grid-cols-3">
        <Link href={to("contests", { saved: 1 })} className="flex flex-col justify-between rounded-xl border border-line p-4 transition-colors hover:bg-surface">
          <div>
            <p className="text-xs font-semibold text-muted">곧 끝나는 공모</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{urgent.length}건</p>
          </div>
          <div className="mt-3 text-xs text-muted">
            {urgent[0] ? (
              <span className="flex flex-col gap-1">
                <DeadlineBadge dDay={urgent[0].d_day} />
                <span className="line-clamp-1 font-medium text-foreground">{urgent[0].title}</span>
              </span>
            ) : (
              "일주일 안에 끝나는 관심 공모 없음"
            )}
          </div>
        </Link>

        <Link
          href={newContestCount > 0 ? to("contests", { sort: "new" }) : to("bids", { sort: "new", work: "all" })}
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
          href={ideaRows[0] ? `/ideas/${ideaRows[0].id}` : to("ideas")}
          className="flex flex-col justify-between rounded-xl border border-line p-4 transition-colors hover:bg-surface"
        >
          <div>
            <p className="text-xs font-semibold text-muted">내 아이디어</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{ideaCount.toLocaleString()}개</p>
          </div>
          <p className="mt-3 line-clamp-1 text-xs text-muted">{ideaRows[0]?.body ?? "첫 아이디어를 적어 보세요"}</p>
        </Link>
      </section>

      <ApplyNews items={applyNews} />
      <ContinueSection />

      {/* 빠른 실행 버튼 */}
      <h2 className="mt-7 text-lg font-bold">
        바로 가기 <HelpTip id="quick" />
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {HOME_QUICK_LINKS.map((item, idx) => (
          <Link key={item.href} href={item.href} className={`${idx === 0 ? PRIMARY : SECONDARY} min-h-14 text-base`}>
            {item.label}
          </Link>
        ))}
      </div>
      <Link href={to("help")} className={`mt-5 inline-flex min-h-11 items-center text-sm ${LINK}`}>
        모르는 게 있으면 도움말 보기 →
      </Link>
    </Page>
  );
}
