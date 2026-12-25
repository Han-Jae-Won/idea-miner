import Link from "next/link";
import { Guide } from "@/components/guide";
import { HelpTip } from "@/components/help-tip";
import { LINK, Page, PRIMARY, SECONDARY, SearchForm } from "@/components/ui";
import { dDayLabel, daysLeft, type ContestRow } from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

/** 홈 = 컨트롤 센터. 오늘 할 일과 빠른 실행만 보여 주고, 목록은 각 축 화면으로 보낸다 */
// 오늘 날짜 기준이라 요청 때마다 새로 그린다. 빌드 때 미리 그리면 DB 환경변수가 없는 미리보기 배포가 실패한다.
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
    db().from("ideas").select("id,body,created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(3),
    db().from("crawl_state").select("value").eq("key", "last_incremental").maybeSingle(),
  ]).catch(() => [empty, empty, empty, empty, empty] as const);

  const urgent = ((saved.data ?? []) as unknown as { contests: Omit<ContestRow, "d_day"> }[])
    .map(({ contests: c }) => ({ ...c, d_day: daysLeft(c.end_date, now) }))
    .filter((c) => c.d_day !== null && c.d_day >= 0 && c.d_day <= 7)
    .sort((a, b) => (a.d_day ?? 99) - (b.d_day ?? 99))
    .slice(0, 3);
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
        <SearchForm action="/articles" q="" placeholder="글 제목·본문 검색" hidden={{}} />
      </div>

      <h2 className="mt-7 text-lg font-bold">오늘 할 일 <HelpTip id="today" /></h2>
      <div className="mt-3 space-y-3">
        {urgent.length > 0 && (
          <section aria-label="곧 끝나는 공모전" className="rounded-xl border border-line p-4">
            <h3 className="font-bold">곧 끝나는 공모전 <HelpTip id="urgent" /></h3>
            <ul className="mt-2 divide-y divide-line">
              {urgent.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2">
                  <span className={`w-16 shrink-0 font-semibold tabular-nums ${c.d_day !== null && c.d_day <= 3 ? "text-red-600 dark:text-red-400" : ""}`}>
                    {dDayLabel(c.d_day)}
                  </span>
                  <span className="min-w-0 flex-1 leading-snug font-medium break-words">{c.title}</span>
                  <Link href={`/prompt?contest=${c.id}`} className={`${PRIMARY} shrink-0`}>
                    준비하기
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(newContestCount > 0 || newBidCount > 0) && (
          <section aria-label="새 공고" className="flex items-center gap-3 rounded-xl border border-line p-4">
            <div className="min-w-0 flex-1">
              <h3 className="font-bold">새 공고 <HelpTip id="fresh" /></h3>
              <p className="mt-1 text-sm text-muted">
                오늘 새 공모 {newContestCount.toLocaleString()}건 · 외주 {newBidCount.toLocaleString()}건
              </p>
            </div>
            <Link href={newContestCount > 0 ? "/contests?sort=new" : "/bids"} className={`${SECONDARY} shrink-0`}>
              보기
            </Link>
          </section>
        )}

        {ideaCount > 0 && (
          <section aria-label="만들고 있는 아이디어" className="rounded-xl border border-line p-4">
            <h3 className="font-bold">만들고 있는 아이디어 <HelpTip id="making" /></h3>
            <p className="mt-1 text-sm text-muted">적어 둔 아이디어 {ideaCount.toLocaleString()}개</p>
            {ideaRows[0] && <p className="mt-2 line-clamp-2 leading-snug font-medium break-words">{ideaRows[0].body}</p>}
            <Link href={ideaRows[0] ? `/ideas/${ideaRows[0].id}` : "/ideas"} className={`${PRIMARY} mt-3 w-full`}>
              이어서 만들기
            </Link>
          </section>
        )}

        {urgent.length === 0 && newContestCount === 0 && newBidCount === 0 && ideaCount === 0 && (
          <p className="rounded-xl border border-line p-4 text-sm text-muted">오늘 꼭 챙길 일은 없어요. 아래에서 바로 시작하세요.</p>
        )}
      </div>

      <h2 className="mt-7 text-lg font-bold">바로 가기 <HelpTip id="quick" /></h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Link href="/contests" className={`${PRIMARY} min-h-14 text-base`}>
          공모 찾기
        </Link>
        <Link href="/topics" className={`${SECONDARY} min-h-14 text-base`}>
          아이디어 뽑기
        </Link>
        <Link href="/prompt?mode=design" className={`${SECONDARY} min-h-14 text-base`}>
          앱·웹 기획 시작
        </Link>
        <Link href="/prompt" className={`${SECONDARY} min-h-14 text-base`}>
          AI에게 시킬 말 만들기
        </Link>
      </div>
      <Link href="/help" className={`mt-5 inline-flex min-h-11 items-center text-sm ${LINK}`}>
        모르는 게 있으면 도움말 보기 →
      </Link>
    </Page>
  );
}
