import Link from "next/link";
import { KIND_LABEL, PLATFORMS, TOPICS, type Kind } from "@/lib/classify";
import { connection } from "next/server";
import { db } from "@/lib/db";

type MonthRow = { month: string; kind: string; cnt: number };
type TopicRow = { topic: string; recent_cnt: number; base_cnt: number; total_cnt: number; avg_views: number; avg_notes: number };
type CellRow = { topic: string; platform: string; cnt: number };

const RECENT = 3; // 최근 3개월
const BASE = 12; // 그 앞 12개월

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
    db().rpc("topic_trends", { recent_months: RECENT, base_months: BASE, only_kind: "project" }),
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

  // 분야 증감: 최근 월평균 vs 이전 월평균
  const topicRows = ((topics.data ?? []) as TopicRow[]).map((t) => {
    const recent = Number(t.recent_cnt) / RECENT;
    const base = Number(t.base_cnt) / BASE;
    return { ...t, recent, base, change: base > 0 ? recent / base : recent > 0 ? Infinity : 0 };
  });
  const byRecent = [...topicRows].sort((a, b) => b.recent - a.recent);
  const maxRecent = Math.max(0.1, ...byRecent.map((t) => Math.max(t.recent, t.base)));

  // 빈틈 1: 관심(평균 조회수)은 높은데 만든 사람은 적은 분야
  const medianViews = median(topicRows.map((t) => Number(t.avg_views)));
  const medianCount = median(topicRows.map((t) => Number(t.total_cnt)));
  const underserved = topicRows
    .filter((t) => Number(t.avg_views) >= medianViews && Number(t.total_cnt) <= medianCount)
    .sort((a, b) => Number(b.avg_views) - Number(a.avg_views));

  // 빈틈 2: 분야 x 플랫폼 교차표
  const cell = new Map<string, number>();
  for (const r of (matrix.data ?? []) as CellRow[]) cell.set(`${r.topic}|${r.platform}`, Number(r.cnt));
  const topicNames = Object.keys(TOPICS);
  const platformNames = Object.keys(PLATFORMS);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href="/" className="text-sm text-zinc-500">
        ← 목록
      </Link>
      <h1 className="mt-2 text-xl font-bold">트렌드 · 빈틈</h1>
      <p className="mt-1 text-xs text-zinc-500">제목·태그·본문의 키워드로 자동 분류한 결과입니다 (규칙 기반이라 틀린 분류가 섞여 있습니다).</p>

      <section className="mt-6">
        <h2 className="font-semibold">월별 글 수 (최근 24개월)</h2>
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
        <div className="mt-1 flex justify-between text-[10px] text-zinc-400">
          <span>{monthList[0]?.[0].slice(0, 7)}</span>
          <span>{monthList.at(-1)?.[0].slice(0, 7)}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
          {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className={`inline-block h-2.5 w-2.5 rounded-sm ${KIND_COLOR[k]}`} />
              {KIND_LABEL[k]}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-semibold">사이드프로젝트 분야별 증감</h2>
        <p className="mt-1 text-xs text-zinc-500">
          월평균 글 수: <span className="font-semibold text-blue-600">최근 {RECENT}개월</span> vs <span className="text-zinc-400">이전 {BASE}개월</span>
        </p>
        <ul className="mt-3 space-y-2.5">
          {byRecent.map((t) => (
            <li key={t.topic}>
              <Link href={`/?kind=project&topic=${encodeURIComponent(t.topic)}`} className="block">
                <div className="flex items-baseline justify-between text-sm">
                  <span>{t.topic}</span>
                  <span className={`text-xs ${t.change >= 1.3 ? "font-semibold text-red-600" : t.change <= 0.7 ? "text-zinc-400" : "text-zinc-500"}`}>
                    {t.recent.toFixed(1)} / {t.base.toFixed(1)}
                    {t.change === Infinity ? " 신규" : t.base > 0 ? ` ${t.change >= 1 ? "▲" : "▼"}${Math.round(Math.abs(t.change - 1) * 100)}%` : ""}
                  </span>
                </div>
                <div className="mt-1 h-1.5 rounded bg-zinc-100 dark:bg-zinc-800">
                  <div className="h-1.5 rounded bg-blue-600" style={{ width: `${(t.recent / maxRecent) * 100}%` }} />
                </div>
                <div className="mt-0.5 h-1 rounded bg-zinc-100 dark:bg-zinc-800">
                  <div className="h-1 rounded bg-zinc-400" style={{ width: `${(t.base / maxRecent) * 100}%` }} />
                </div>
              </Link>
            </li>
          ))}
          {byRecent.length === 0 && <li className="text-sm text-zinc-500">아직 분류된 글이 없습니다.</li>}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-semibold">빈틈 후보 ① 관심은 높은데 만든 사람이 적은 분야</h2>
        <p className="mt-1 text-xs text-zinc-500">평균 조회수는 중간 이상인데, 사이드프로젝트 글 수는 중간 이하인 분야</p>
        <ul className="mt-3 divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
          {underserved.map((t) => (
            <li key={t.topic} className="flex justify-between py-2">
              <Link href={`/?kind=project&topic=${encodeURIComponent(t.topic)}`}>{t.topic}</Link>
              <span className="text-xs text-zinc-500">
                글 {t.total_cnt}개 · 평균 조회 {Number(t.avg_views).toLocaleString()} · 댓글 {t.avg_notes}
              </span>
            </li>
          ))}
          {underserved.length === 0 && <li className="py-2 text-zinc-500">데이터가 더 쌓이면 보입니다.</li>}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-semibold">빈틈 후보 ② 분야 × 플랫폼 조합</h2>
        <p className="mt-1 text-xs text-zinc-500">숫자 = 사이드프로젝트 글 수. 빈 칸은 아직 아무도 올리지 않은 조합입니다. 칸을 누르면 해당 글 목록.</p>
        <div className="-mx-4 mt-3 overflow-x-auto px-4">
          <table className="text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-background" />
                {platformNames.map((p) => (
                  <th key={p} className="px-1 pb-1 align-bottom font-normal text-zinc-500">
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
                          href={`/?kind=project&topic=${encodeURIComponent(t)}&platform=${encodeURIComponent(p)}`}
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
    </main>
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
