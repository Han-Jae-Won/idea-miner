import Link from "next/link";
import { HelpTip } from "@/components/help-tip";
import { Chip, ChipRow, LINK, NOTE, Page, PageTitle } from "@/components/ui";
import { KIND_LABEL, PLATFORMS, TOPICS, type Kind } from "@/lib/classify";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { IdeaChart, type IdeaPoint } from "./idea-chart";

type MonthRow = { month: string; kind: string; cnt: number };
type TopicRow = { topic: string; recent_cnt: number; base_cnt: number; recent_total: number; base_total: number; interest: number | null; interest_cnt: number };
type CellRow = { topic: string; platform: string; cnt: number };

const RECENT = 3; // 최근 3개월
const BASE = 12; // 그 앞 12개월
const MOVE = 3; // 비중이 이만큼(%p) 넘게 바뀌어야 늘었다/줄었다고 본다
const INTERESTED = 55; // 관심도 50이 보통. 50 근처는 우연일 수 있어 조금 높게 잡는다
const MIN_POSTS = 5; // 관심도를 계산한 글이 이보다 적으면 관심도를 믿기 어려워 빈틈 후보에서 뺀다
const FEW_POSTS = 20; // 이보다 적으면 보여 주되 우연일 수 있다고 표시한다

const KIND_COLOR: Record<Kind, string> = {
  project: "bg-blue-600",
  education: "bg-amber-500",
  event: "bg-violet-500",
  career: "bg-rose-500",
  community: "bg-teal-500",
  outsourcing: "bg-orange-700",
  survey: "bg-lime-600",
  promo: "bg-pink-400",
  other: "bg-zinc-400",
};

export default async function TrendsPage() {
  await connection(); // 매 요청마다 DB에서 새로 읽기 (빌드 때 미리 만들지 않음)
  const [monthly, topics, matrix] = await Promise.all([
    db().rpc("monthly_kind_counts", { months: 24 }),
    db().rpc("topic_share_trends", { recent_months: RECENT, base_months: BASE, only_kind: "project" }),
    db().rpc("topic_platform_matrix", { only_kind: "project" }),
  ]);
  for (const r of [monthly, topics, matrix]) if (r.error) throw r.error;

  // 월별 막대
  const months = new Map<string, Map<string, number>>();
  for (const r of (monthly.data ?? []) as MonthRow[]) {
    const m = months.get(r.month) ?? new Map<string, number>();
    m.set(r.kind, Number(r.cnt));
    months.set(r.month, m);
  }
  const monthList = [...months.entries()].sort(([a], [b]) => a.localeCompare(b));
  const maxMonth = Math.max(1, ...monthList.map(([, m]) => [...m.values()].reduce((a, b) => a + b, 0)));

  // 분야 증감: 건수가 아니라 비중으로. 글 전체가 늘면 건수는 모든 분야가 늘어 보이기 때문
  const data = (topics.data ?? []) as TopicRow[];
  const recentTotal = Number(data[0]?.recent_total ?? 0);
  const baseTotal = Number(data[0]?.base_total ?? 0);
  const topicRows = data.map((t) => {
    const recent = recentTotal ? (Number(t.recent_cnt) / recentTotal) * 100 : 0;
    const base = baseTotal ? (Number(t.base_cnt) / baseTotal) * 100 : 0;
    return { ...t, cnt: Number(t.interest_cnt), interest: Number(t.interest ?? 0), recent, base, change: recent - base };
  });
  const byRecent = [...topicRows].sort((a, b) => b.recent - a.recent);
  const maxShare = Math.max(1, ...topicRows.map((t) => Math.max(t.recent, t.base)));

  // 아이디어 발굴 차트: 같은 달 글끼리 비교한 조회수 순위는 높은데 최근 올라온 글은 적은 분야를 찾는다.
  // 그중 이미 빠르게 늘고 있는 분야는 빈틈 후보에서 빼고 따로 표시한다.
  const medianCnt = median(topicRows.map((t) => Number(t.recent_cnt)));
  const ideaPoints = topicRows
    .filter((t) => t.cnt >= MIN_POSTS)
    .map((t): IdeaPoint => {
      const recentCnt = Number(t.recent_cnt);
      const inZone = t.interest >= INTERESTED && recentCnt <= medianCnt;
      return { topic: t.topic, recentCnt, few: t.cnt < FEW_POSTS, interest: t.interest, change: t.change, status: !inZone ? "none" : t.change < MOVE ? "gap" : "rising" };
    });
  const underserved = ideaPoints.filter((t) => t.status === "gap").sort((a, b) => b.interest - a.interest);

  // 빈틈 2: 분야 x 플랫폼 교차표
  const cell = new Map<string, number>();
  for (const r of (matrix.data ?? []) as CellRow[]) cell.set(`${r.topic}|${r.platform}`, Number(r.cnt));
  const topicNames = Object.keys(TOPICS);
  const platformNames = Object.keys(PLATFORMS);

  return (
    <Page>
      <PageTitle title="흐름 · 빈틈" help="trends">제목·태그·본문의 키워드로 자동 분류한 결과입니다 (규칙 기반이라 틀린 분류가 섞여 있습니다).</PageTitle>
      <div className="mt-4">
        <ChipRow label="이 화면의 차례">
          <Chip href="#chart">발굴 차트</Chip>
          <Chip href="#monthly">월별 글 수</Chip>
          <Chip href="#share">분야별 비중</Chip>
          <Chip href="#gaps">분야 × 플랫폼</Chip>
        </ChipRow>
      </div>

      <section id="chart" className="mt-6">
        <h2 className="text-lg font-bold">아이디어 발굴 차트 <HelpTip id="chart" /></h2>
        <p className={`mt-1 ${NOTE}`}>
          왼쪽 위로 갈수록 관심은 높은데 만든 사람이 적은 분야입니다. 세로 = 관심도: 같은 달에 올라온 글끼리 비교한 조회수 순위 (0~100, 50이 보통). 서로 눌러 주는 품앗이가 많은 테스터 모집 글은 관심도에서 뺐습니다. 점을 누르면 자세히 볼 수 있습니다.
        </p>
        <IdeaChart points={ideaPoints} maxCnt={medianCnt} minInterest={INTERESTED} recentMonths={RECENT} fewPosts={FEW_POSTS} />

        <h3 className="mt-6 text-sm font-semibold">노려볼 만한 분야</h3>
        <p className={`mt-1 ${NOTE}`}>
          관심도 {INTERESTED} 이상, 최근 글 {medianCnt}개 이하(분야들의 중간값), 빠르게 늘고 있지 않은 분야입니다.
        </p>
        <ul className="mt-2 divide-y divide-line text-sm">
          {underserved.map((t) => (
            <li key={t.topic}>
              <Link href={`/articles?topic=${encodeURIComponent(t.topic)}`} className="flex min-h-11 items-center justify-between gap-3 py-2">
                <span className={`shrink-0 ${LINK}`}>{t.topic}</span>
                <span className="text-right text-xs text-muted">
                  관심도 {t.interest} · 최근 {RECENT}개월 {t.recentCnt}개{t.few ? " · 글 적음" : ""}
                </span>
              </Link>
            </li>
          ))}
          {underserved.length === 0 && <li className="py-2 text-muted">지금은 조건에 맞는 분야가 없습니다.</li>}
        </ul>
        <details className="mt-2 text-xs text-muted">
          <summary className="cursor-pointer py-1">차트 숫자를 표로 보기</summary>
          <table className="mt-2 w-full tabular-nums">
            <thead>
              <tr className="text-right">
                <th className="py-1 text-left font-normal">분야</th>
                <th className="font-normal">관심도</th>
                <th className="font-normal">최근 {RECENT}개월</th>
                <th className="font-normal">비중 변화</th>
              </tr>
            </thead>
            <tbody>
              {[...ideaPoints]
                .sort((a, b) => b.interest - a.interest)
                .map((t) => (
                  <tr key={t.topic} className="border-t border-line text-right">
                    <th className="py-1 text-left font-normal text-foreground">{t.topic}</th>
                    <td>{t.interest}</td>
                    <td>{t.recentCnt}개</td>
                    <td>
                      {t.change >= 0 ? "+" : "−"}
                      {Math.abs(t.change).toFixed(1)}%p
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </details>
      </section>

      <section id="monthly" className="mt-10">
        <h2 className="text-lg font-bold">월별 글 수 (최근 24개월)</h2>
        <div className="mt-3 flex h-40 items-end gap-[3px]">
          {monthList.map(([month, m]) => {
            const total = [...m.values()].reduce((a, b) => a + b, 0);
            return (
              <div key={month} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${month.slice(0, 7)} · ${total}건`}>
                {(Object.keys(KIND_LABEL) as Kind[])
                  .filter((k) => m.get(k))
                  .reverse()
                  .map((k) => (
                    <div key={k} className={KIND_COLOR[k]} style={{ height: `${((m.get(k) ?? 0) / maxMonth) * 100}%` }} />
                  ))}
              </div>
            );
          })}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-muted">
          <span>{monthList[0]?.[0].slice(0, 7)}</span>
          <span>{monthList.at(-1)?.[0].slice(0, 7)}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className={`inline-block h-2.5 w-2.5 rounded-sm ${KIND_COLOR[k]}`} />
              {KIND_LABEL[k]}
            </span>
          ))}
        </div>
      </section>

      <section id="share" className="mt-10">
        <h2 className="text-lg font-bold">사이드프로젝트 분야별 비중 <HelpTip id="share" /></h2>
        <p className={`mt-1 ${NOTE}`}>
          사이드프로젝트 글 100개 중 몇 개인지: <span className="font-semibold text-blue-600">최근 {RECENT}개월</span> vs{" "}
          <span className="text-muted">이전 {BASE}개월</span>. 한 글이 여러 분야에 들 수 있습니다.
        </p>
        <p className={`mt-1 ${NOTE}`}>
          전체 글은 월평균 {Math.round(baseTotal / BASE)}건에서 {Math.round(recentTotal / RECENT)}건이 됐습니다.
        </p>
        <ul className="mt-3 space-y-2.5">
          {byRecent.map((t) => (
            <li key={t.topic}>
              <Link href={`/articles?topic=${encodeURIComponent(t.topic)}`} className="block">
                <div className="flex items-baseline justify-between text-sm">
                  <span>{t.topic}</span>
                  <span className={`text-xs ${t.change >= MOVE ? "font-semibold text-red-600 dark:text-red-400" : t.change <= -MOVE ? "font-semibold text-accent" : "text-muted"}`}>
                    {t.base.toFixed(0)}% → {t.recent.toFixed(0)}%{t.change >= MOVE ? " ▲" : t.change <= -MOVE ? " ▼" : ""}
                  </span>
                </div>
                <div className="mt-1 h-1.5 rounded bg-surface">
                  <div className="h-1.5 rounded bg-blue-600" style={{ width: `${(t.recent / maxShare) * 100}%` }} />
                </div>
                <div className="mt-0.5 h-1 rounded bg-surface">
                  <div className="h-1 rounded bg-zinc-400" style={{ width: `${(t.base / maxShare) * 100}%` }} />
                </div>
              </Link>
            </li>
          ))}
          {byRecent.length === 0 && <li className="text-sm text-muted">아직 분류된 글이 없습니다.</li>}
        </ul>
      </section>

      <section id="gaps" className="mt-10">
        <h2 className="text-lg font-bold">빈틈 후보: 분야 × 플랫폼 조합 <HelpTip id="gaps" /></h2>
        <p className={`mt-1 ${NOTE}`}>숫자 = 사이드프로젝트 글 수. 빈 칸은 아직 아무도 올리지 않은 조합입니다. 칸을 누르면 해당 글 목록.</p>
        <div className="-mx-4 mt-3 overflow-x-auto px-4">
          <table className="text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-background" />
                {platformNames.map((p) => (
                  <th key={p} className="px-1 pb-1 align-bottom font-normal text-muted">
                    <div className="w-12 leading-tight">{p}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topicNames.map((t) => (
                <tr key={t}>
                  <th className="sticky left-0 bg-background pr-2 text-left font-normal whitespace-nowrap">{t}</th>
                  {platformNames.map((p) => {
                    const n = cell.get(`${t}|${p}`) ?? 0;
                    return (
                      <td key={p} className="p-0.5">
                        <Link
                          href={`/articles?kind=project&topic=${encodeURIComponent(t)}&platform=${encodeURIComponent(p)}`}
                          className={`flex h-8 w-12 items-center justify-center rounded ${heat(n)}`}
                        >
                          {n || ""}
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Page>
  );
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function heat(n: number): string {
  if (n === 0) return "border border-dashed border-red-300 dark:border-red-900";
  if (n < 3) return "bg-blue-100 dark:bg-blue-950";
  if (n < 10) return "bg-blue-300 dark:bg-blue-800";
  if (n < 30) return "bg-blue-500 text-white";
  return "bg-blue-700 text-white";
}
