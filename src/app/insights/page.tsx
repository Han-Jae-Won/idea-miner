import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { HelpTip, TermTip } from "@/components/help-tip";
import { IdeaCandidateCard } from "@/components/idea-candidate-card";
import { SendButtons } from "@/components/send-buttons";
import { Chip, ChipRow, LINK, LIST, NOTE as NOTE_TEXT, Page, PageTitle, ROW } from "@/components/ui";
import { formatWon } from "@/lib/bids";
import { classify } from "@/lib/classify";
import { mergeContests, safeUrl, type ContestRow } from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  BASE_MONTHS,
  FEW_POSTS,
  INTERESTED,
  MIN_BIDS,
  PAIN_MARGIN,
  RECENT_MONTHS,
  RISING,
  SIGNALS,
  SIGNAL_LABEL,
  deadlines,
  isBuildContest,
  isOpenBid,
  repeatedSystems,
  supplyDemand,
  topicInsights,
  typicalPain,
  type Bid,
  type PainPost,
  type Signal,
  type TopicInsight,
  type TrendRow,
} from "@/lib/insights";
import { articleHref } from "@/lib/path";
import { itemHref, itemKey } from "@/lib/item-ref";
import { to } from "@/lib/routes";

export const metadata: Metadata = { title: "노려볼 분야 · idea-miner" };

const HERE = "/insights";
const NOTE = `mt-1 ${NOTE_TEXT}`;
const SUPPLY = "bg-[#257de0] dark:bg-[#338ced]";
const DEMAND = "bg-[#f47230] dark:bg-[#e76624]";
const CHART_ROWS = 8;

export default async function InsightsPage() {
  await connection(); // 매 요청마다 DB에서 새로 읽기
  const now = new Date();
  const [trends, pains, bidRows, contestRows, ideas, saved] = await Promise.all([
    db().rpc("topic_share_trends", { recent_months: RECENT_MONTHS, base_months: BASE_MONTHS, only_kind: "project" }),
    db()
      .from("articles")
      .select("id,title,topics,pains")
      .eq("kind", "project")
      .neq("pains", "{}")
      .gte("created_at", periodStart(now))
      .order("created_at", { ascending: false })
      .limit(1000),
    // 연말 유지보수 재계약이 대부분이라, 새로 만드는 일(구축·개발)만 본다
    db()
      .from("bids")
      .select("id,title,agency,demand_org,budget,notice_at,close_at,url,topics")
      .eq("work", "build")
      .or("notice_kind.is.null,notice_kind.not.like.*취소*")
      .order("notice_at", { ascending: false, nullsFirst: false })
      .limit(1000),
    db()
      .from("contests_open")
      .select("id,source,title,host,interests,target,start_date,end_date,url,first_seen_at,d_day,prize_first,prize_total")
      .order("end_date", { ascending: true, nullsFirst: false })
      .order("id", { ascending: false })
      .limit(1000),
    db().from("ideas").select("id,body").order("created_at", { ascending: false }).limit(5),
    db().from("saved_articles").select("article_id,memo,articles!inner(title,topics)").order("created_at", { ascending: false }).limit(5),
  ]);
  for (const r of [trends, pains, bidRows, contestRows, ideas, saved]) if (r.error) throw r.error;

  const allBids = (bidRows.data ?? []) as Bid[];
  const openBids = allBids.filter((b) => isOpenBid(b, now.getTime()));
  const contests = mergeContests((contestRows.data ?? []) as ContestRow[]).filter(isBuildContest);
  const trendRows = (trends.data ?? []) as TrendRow[];
  const painPosts = (pains.data ?? []) as PainPost[];
  const { topics, avgPainRate, roomLimit } = topicInsights({ trends: trendRows, pains: painPosts, bids: openBids, contests });

  // 되풀이되는 시스템마다 이미 만든 글이 몇 개인지. 목록 화면의 검색과 같은 조건이라 눌러서 확인할 수 있다
  const systems = await Promise.all(
    repeatedSystems(allBids).map(async (s) => {
      const { count, error } = await db()
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("kind", "project")
        .or(`title.ilike.%${s.q}%,body_text.ilike.%${s.q}%`);
      if (error) throw error;
      return { ...s, made: count ?? 0 };
    }),
  );

  const best = topics.filter((t) => t.score >= 2).slice(0, 3);
  const compared = supplyDemand(topics);
  const chart = [...compared]
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))
    .slice(0, CHART_ROWS)
    .sort((a, b) => b.gap - a.gap);
  const chartMax = Math.max(1, ...chart.flatMap((r) => [r.supply, r.demand]));
  const soon = deadlines(openBids, contests, now.getTime());
  const mine = [
    ...((ideas.data ?? []) as { id: number; body: string }[]).map((i) => ({
      key: `i${i.id}`,
      kind: "아이디어",
      text: i.body,
      href: `/ideas/${i.id}`,
      topics: classify({ title: i.body }).topics,
    })),
    ...((saved.data ?? []) as unknown as { article_id: number; memo: string; articles: { title: string; topics: string[] } }[]).map((s) => ({
      key: `s${s.article_id}`,
      kind: "저장함",
      text: s.memo || s.articles.title,
      href: articleHref(s.article_id, HERE),
      topics: s.articles.topics,
    })),
  ];
  const byTopic = new Map(topics.map((t) => [t.topic, t]));
  const oldestBid = allBids.at(-1)?.notice_at ?? null;
  const recentTotal = Number(trendRows[0]?.recent_total ?? 0);

  // 맨 위 한 줄 통찰
  const demandLed = openBids.length ? compared[0] : undefined;
  const crowding = [...topics].sort((a, b) => b.change - a.change)[0];
  const painful = topics.filter((t) => t.on.pain && !t.few).sort((a, b) => b.painRate - a.painRate)[0];
  const unmet = systems.filter((s) => s.made <= 3)[0];

  return (
    <Page>
      <PageTitle title="노려볼 분야" guide="insights">
        최근 {RECENT_MONTHS}개월에 개인이 만든 것을 소개한 글 {recentTotal.toLocaleString()}개, 불편을 적은 글 {painPosts.length.toLocaleString()}개, 신청받는 외주 공고{" "}
        {openBids.length.toLocaleString()}건, 개발·창업 공모전 {contests.length.toLocaleString()}건을 함께 본 결과입니다.
      </PageTitle>

      <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed">
        {unmet && (
          <Headline>
            <b>{unmet.name}</b> 시스템은 기관 {unmet.orgs}곳이 따로 맡겼는데, 이 말이 나오는 사이드프로젝트 글은 {unmet.made}개뿐입니다.
          </Headline>
        )}
        {demandLed && demandLed.gap >= RISING && (
          <Headline>
            공공기관이 맡기는 일은 <b>{demandLed.topic}</b>에 몰려 있습니다. 공고에서는 {pct(demandLed.demand)}, 사이드프로젝트 글에서는 {pct(demandLed.supply)}를 차지합니다.
          </Headline>
        )}
        {painful && (
          <Headline>
            불편해서 만들었다는 말이 가장 잦은 분야는 <b>{painful.topic}</b>입니다. 글 100개 중 {Math.round(painful.painRate)}개로, 전체 평균은 {Math.round(avgPainRate)}개입니다.
          </Headline>
        )}
        {crowding && crowding.change >= RISING && (
          <Headline>
            <b>{crowding.topic}</b> 글이 가장 빠르게 늘었습니다({moved(crowding.change)}).{" "}
            {crowding.on.interest ? "인기도 많아 서둘러 볼 만합니다." : "인기는 많지 않아서 새로 뛰어들기에는 붐빕니다."}
          </Headline>
        )}
      </ul>

      <div className="mt-6">
        <ChipRow label="이 화면의 차례">
          <Chip href="#best">노려볼 분야</Chip>
          <Chip href="#signals">점수표</Chip>
          <Chip href="#compare">만드는 쪽·맡기는 쪽</Chip>
          <Chip href="#systems">똑같이 맡기는 일</Chip>
          <Chip href="#deadlines">가까운 마감</Chip>
          <Chip href="#mine">내 아이디어</Chip>
        </ChipRow>
      </div>

      <section id="best" className="mt-6">
        <h2 className="text-lg font-bold">지금 노려볼 분야 <HelpTip id="best" /></h2>
        <p className={NOTE}>아래 점수표에서 파란 칸이 가장 많은 분야입니다.</p>
        <ol className="mt-3 space-y-3">
          {best.map((t) => (
            <TopicCard key={t.topic} t={t} />
          ))}
          {best.length === 0 && <li className="text-sm text-muted">지금은 파란 칸이 두 개 이상인 분야가 없습니다.</li>}
        </ol>
      </section>

      <section id="signals" className="mt-10">
        <h2 className="text-lg font-bold">분야별 점수표 <HelpTip id="signals" /></h2>
        <p className={NOTE}>파란 칸이 많을수록 좋은 분야입니다. 숫자를 누르면 그 목록을 볼 수 있습니다.</p>
        <table className="mt-3 w-full table-fixed border-separate border-spacing-x-0.5 border-spacing-y-0.5 text-xs">
          <thead>
            <tr className="text-muted">
              <th className="w-[31%] pb-1 text-left font-normal">분야</th>
              {SIGNALS.map((s) => (
                <th key={s} scope="col" className="pb-1 font-normal">
                  <TermTip id={s} className="min-h-10 w-full">
                    {SIGNAL_LABEL[s]}
                  </TermTip>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {topics.map((t) => (
              <tr key={t.topic}>
                <th scope="row" className="pr-1 text-left font-normal">
                  {t.topic}
                </th>
                {SIGNALS.map((s) => (
                  <SignalCell key={s} t={t} s={s} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <details className="mt-2 text-xs leading-relaxed text-muted">
          <summary className="cursor-pointer py-1">파란 칸이 되는 기준</summary>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            <li>인기: 같은 달 글끼리 비교한 조회수 순위가 {INTERESTED} 이상 (50이 보통). *는 글이 {FEW_POSTS}개 미만이라 우연일 수 있다는 표시입니다.</li>
            <li>
              빈자리: 최근 {RECENT_MONTHS}개월 글이 {roomLimit}개 이하 (분야들의 중간값)
            </li>
            <li>
              불편: 불편을 적은 글이 3개 이상이고, 그 비율이 평균({Math.round(avgPainRate)}%)의 {PAIN_MARGIN}배를 넘음. 최근 {RECENT_MONTHS + BASE_MONTHS}개월 글 기준입니다.
            </li>
            <li>외주: 접수 중인 나라장터의 새로 만들기 공고가 {MIN_BIDS}건 이상</li>
            <li>공모전: 접수 중인 개발·창업 공모전 중 제목이 이 분야인 것이 1건 이상</li>
          </ul>
        </details>
      </section>

      <section id="compare" className="mt-10">
        <h2 className="text-lg font-bold">만드는 쪽과 맡기는 쪽 <HelpTip id="compare" /></h2>
        <p className={NOTE}>
          사이드프로젝트 글과 공공 외주 공고가 각각 어느 분야에 쏠려 있는지 비교했습니다. 차이가 큰 분야 {chart.length}개이고, 위로 갈수록 맡기는 쪽이 더 많습니다.
        </p>
        {openBids.length > 0 ? (
          <>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <Key color={SUPPLY}>사이드프로젝트 글 (최근 {RECENT_MONTHS}개월)</Key>
              <Key color={DEMAND}>외주 공고 (접수 중)</Key>
            </div>
            <ul className="mt-3 space-y-3">
              {chart.map((r) => (
                <li key={r.topic}>
                  <p className="text-sm">{r.topic}</p>
                  <Bar value={r.supply} max={chartMax} color={SUPPLY} />
                  <Bar value={r.demand} max={chartMax} color={DEMAND} />
                </li>
              ))}
            </ul>
            <details className="mt-3 text-xs text-muted">
              <summary className="cursor-pointer py-1">모든 분야를 표로 보기</summary>
              <table className="mt-2 w-full tabular-nums">
                <thead>
                  <tr className="text-right">
                    <th className="py-1 text-left font-normal">분야</th>
                    <th className="font-normal">글</th>
                    <th className="font-normal">공고</th>
                    <th className="font-normal">차이</th>
                  </tr>
                </thead>
                <tbody>
                  {compared.map((r) => (
                    <tr key={r.topic} className="border-t border-line text-right">
                      <th scope="row" className="py-1 text-left font-normal text-foreground">
                        {r.topic}
                      </th>
                      <td>{pct(r.supply)}</td>
                      <td>{pct(r.demand)}</td>
                      <td>{points(r.gap)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 leading-relaxed">한 건에 여러 분야가 붙을 수 있어, 붙은 분야 전체를 100으로 놓은 비율입니다. 분야를 알 수 없는 공고는 빠집니다.</p>
            </details>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">신청받는 외주 공고가 없어 비교할 수 없습니다.</p>
        )}
      </section>

      <section id="systems" className="mt-10">
        <h2 className="text-lg font-bold">여러 기관이 똑같이 맡기는 일 <HelpTip id="systems" /></h2>
        <p className={NOTE}>
          기관마다 따로 돈을 들여 만들고 있어서, 하나를 잘 만들면 여러 곳에 팔 수도 있습니다. {oldestBid && `${formatDate(oldestBid)} 이후 `}외주 공고에서 기관 3곳 이상이 맡긴 것만 모았습니다.
        </p>
        <ul className={`mt-2 ${LIST}`}>
          {systems.map((s) => (
            <li key={s.name} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{s.name}</span>
                <span className="shrink-0 text-sm">
                  기관 <b>{s.orgs}곳</b>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {s.budget !== null && `보통 ${formatWon(s.budget)} · `}
                <Link href={`/articles?q=${encodeURIComponent(s.q)}`} className={LINK}>
                  &lsquo;{s.q}&rsquo;가 나오는 글 {s.made}개
                </Link>
                {" · "}
                <Link href={`/bids?status=all&q=${encodeURIComponent(s.q)}`} className={`${LINK} whitespace-nowrap`}>
                  공고 찾기
                </Link>
              </p>
              {s.example && <p className="mt-1 truncate text-xs text-muted">예: {s.example.title}</p>}
              <div className="mt-2">
                <SendButtons
                  id={`system:${s.name}`}
                  text={`${s.name} 시스템 살펴보기`}
                  href={to("bids", { status: "all", q: s.q })}
                  promptHref={to("prompt", { mode: "design", q: `${s.name} 시스템. 공공기관 ${s.orgs}곳이 따로 맡긴 일이라, 하나로 만들어 여러 곳에 팔고 싶다.` })}
                />
              </div>
            </li>
          ))}
          {systems.length === 0 && <li className="py-3 text-sm text-muted">아직 똑같이 맡기는 일이 보이지 않습니다.</li>}
        </ul>
      </section>

      <section id="deadlines" className="mt-10">
        <h2 className="text-lg font-bold">가까운 마감</h2>
        <p className={NOTE}>개발·창업 공모전과 1억 원 이하 외주 공고 중 마감이 가까운 것입니다.</p>
        <ul className={`mt-2 ${LIST}`}>
          {soon.map((d) => (
            <li key={d.key}>
              <a href={safeUrl(d.url)} target="_blank" rel="noopener noreferrer" className={ROW}>
                <span className="line-clamp-2 text-sm font-medium leading-snug break-words">{d.title}</span>
                <span className="mt-0.5 block text-xs text-muted">
                  {d.type === "contest" ? "공모전" : "외주"} · {d.type === "contest" ? formatDate(new Date(d.at).toISOString()) : formatDateTime(new Date(d.at).toISOString())} 마감
                  {d.budget !== null && ` · ${formatWon(d.budget)}`}
                  {d.prize && ` · 상금 ${d.prize}`}
                </span>
              </a>
              <div className="pb-3">
                <SendButtons id={itemKey(d.type, d.key.slice(1))} text={d.title} href={itemHref(d.type, d.title)} promptHref={to("prompt", { [d.type]: d.key.slice(1) })} />
              </div>
            </li>
          ))}
          {soon.length === 0 && <li className="py-3 text-sm text-muted">마감이 정해진 항목이 없습니다.</li>}
        </ul>
        <p className="mt-2 flex gap-4 text-sm">
          <Link href="/contests?interest=dev_ai_startup" className={LINK}>
            공모전 전체 →
          </Link>
          <Link href="/bids" className={LINK}>
            외주 공고 전체 →
          </Link>
        </p>
      </section>

      <section id="mine" className="mt-10">
        <h2 className="text-lg font-bold">내 아이디어의 점수</h2>
        {mine.length > 0 ? (
          <ul className={`mt-2 ${LIST}`}>
            {mine.map((m) => (
              <li key={m.key}>
                <Link href={m.href} className={ROW}>
                  <span className="line-clamp-2 text-sm font-medium leading-snug break-words">{m.text}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                    {m.kind} · {m.topics.length ? m.topics.map((name) => signalText(name, byTopic.get(name))).join(" / ") : "분야를 알 수 없음"}
                  </span>
                </Link>
                <div className="pb-3">
                  <SendButtons
                    id={`mine:${m.key}`}
                    text={m.text.split("\n")[0]}
                    href={m.href}
                    promptHref={m.key.startsWith("i") ? to("prompt", { idea: m.key.slice(1), mode: "design" }) : to("prompt", { article: m.key.slice(1) })}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            <Link href="/ideas" className={LINK}>
              아이디어
            </Link>
            를 적거나 글을 저장하면, 그 분야에 파란 칸이 무엇인지 여기에 나옵니다.
          </p>
        )}
      </section>

      <IdeaCandidateCard
        topics={topics.map((t) => t.topic)}
        pains={[...new Set(painPosts.flatMap((p) => p.pains))].slice(0, 30)}
      />

      <p className="mt-10 text-xs leading-relaxed text-muted">
        컴퓨터가 낱말로 나눈 분야라 틀린 것도 섞여 있습니다. 외주 공고는 {oldestBid ? `${formatDate(oldestBid)} 이후 것만 모였고, ` : ""}공공기관의 수요만 보여 줍니다. 관리하거나 고치는 공고는 계산에서 뺐습니다.
      </p>
    </Page>
  );
}

function TopicCard({ t }: { t: TopicInsight }) {
  const topic = encodeURIComponent(t.topic);
  const pain = typicalPain(t);
  const bid = [...t.bids].sort((a, b) => (a.budget ?? Infinity) - (b.budget ?? Infinity))[0];
  const contest = t.contests[0];
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold">{t.topic}</h3>
        <span className="shrink-0 text-xs text-muted">
          파란 칸 {t.score}/{SIGNALS.length}
        </span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-soft">
        {t.interest !== null && `인기 점수 ${t.interest}${t.few ? "(글이 적어 우연일 수 있음)" : ""}, `}최근 {RECENT_MONTHS}개월 글 {t.posts}개, {moved(t.change)}
        {t.change >= RISING && " (빠르게 느는 중)"}
      </p>
      <dl className="mt-3 space-y-2.5 text-sm">
        {pain && (
          <Evidence label="불편">
            <Link href={articleHref(pain.id, HERE)} className="line-clamp-3">
              {pain.pains[0]}
            </Link>
          </Evidence>
        )}
        {bid && (
          <Evidence label="외주">
            <a href={safeUrl(bid.url ?? "")} target="_blank" rel="noopener noreferrer" className="line-clamp-2">
              {bid.title} <span className="text-muted">({formatWon(bid.budget)})</span>
            </a>
          </Evidence>
        )}
        {contest && (
          <Evidence label="공모전">
            <a href={safeUrl(contest.url)} target="_blank" rel="noopener noreferrer" className="line-clamp-2">
              {contest.title}
            </a>
          </Evidence>
        )}
      </dl>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href={`/articles?topic=${topic}`} className={LINK}>
          글 보기
        </Link>
        {t.painPosts.length > 0 && (
          <Link href={`/pains?topic=${topic}`} className={LINK}>
            불편 보기
          </Link>
        )}
        {t.bids.length > 0 && (
          <Link href={`/bids?topic=${topic}`} className={LINK}>
            공고 {t.bids.length}건
          </Link>
        )}
        <Link
          href={`/ideas?draft=${encodeURIComponent(
            [`[${t.topic}] 분야 아이디어`, pain && `불편: ${pain.pains[0]}`, bid && `관련 외주: ${bid.title}`, contest && `관련 공모전: ${contest.title}`]
              .filter(Boolean)
              .join("\n"),
          )}`}
          className={LINK}
        >
          아이디어로 옮기기 →
        </Link>
      </p>
      <div className="mt-3">
        <SendButtons id={`topic:${t.topic}`} text={`${t.topic} 분야 살펴보기`} href={to("insights") + "#best"} promptHref={to("prompt", { topic: t.topic })} />
      </div>
    </li>
  );
}

function Evidence({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-11 shrink-0 text-xs leading-5 text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 leading-snug break-words">{children}</dd>
    </div>
  );
}

function SignalCell({ t, s }: { t: TopicInsight; s: Signal }) {
  const topic = encodeURIComponent(t.topic);
  const cell: Record<Signal, { text: string; href?: string }> = {
    interest: { text: t.interest === null ? "–" : `${t.interest}${t.few ? "*" : ""}` },
    room: { text: `${t.posts}개`, href: `/articles?topic=${topic}` },
    pain: { text: `${Math.round(t.painRate)}%`, href: t.painPosts.length ? `/pains?topic=${topic}` : undefined },
    bid: { text: `${t.bids.length}건`, href: t.bids.length ? `/bids?topic=${topic}` : undefined },
    contest: { text: `${t.contests.length}건`, href: t.contests.length ? "/contests?interest=dev_ai_startup" : undefined },
  };
  const { text, href } = cell[s];
  const box = `flex h-10 items-center justify-center rounded ${t.on[s] ? "bg-[#b6d5f8] font-semibold text-zinc-900 dark:bg-[#0f4a96] dark:text-white" : "bg-surface text-muted"}`;
  const body = (
    <>
      {text}
      {t.on[s] && <span className="sr-only"> 켜짐</span>}
    </>
  );
  return (
    <td className="p-0">
      {href ? (
        <Link href={href} className={box}>
          {body}
        </Link>
      ) : (
        <span className={box}>{body}</span>
      )}
    </td>
  );
}

function Headline({ children }: { children: React.ReactNode }) {
  return <li className="border-l-2 border-blue-600 pl-3 [&_b]:whitespace-nowrap dark:border-blue-400">{children}</li>;
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="mt-0.5 flex items-center gap-1.5">
      <div className={`h-2.5 rounded-r ${color}`} style={{ width: `${(value / max) * 88}%` }} />
      <span className="text-[11px] leading-none text-muted tabular-nums">{pct(value)}</span>
    </div>
  );
}

function Key({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-2.5 w-2.5 rounded-sm ${color}`} />
      <span>{children}</span>
    </span>
  );
}

function signalText(name: string, t: TopicInsight | undefined): string {
  const on = t ? SIGNALS.filter((s) => t.on[s]).map((s) => SIGNAL_LABEL[s]) : [];
  return `${name}: ${on.length ? on.join("·") : "파란 칸 없음"}`;
}

function pct(n: number): string {
  return `${Math.round(n)}%`;
}

/** 글 100개 가운데 몇 개만큼 늘고 줄었는지. %p 보다 알아듣기 쉬운 말로 */
function moved(n: number): string {
  return `100개 중 ${Math.abs(n).toFixed(1)}개 ${n >= 0 ? "늘었음" : "줄었음"}`;
}

function points(n: number): string {
  return `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(1)}%p`;
}

/** 분야별 추이(topic_share_trends)와 같은 기간의 첫날 0시 (KST) */
function periodStart(now: Date): string {
  const kst = new Date(now.getTime() + 9 * 3_600_000);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - (RECENT_MONTHS - 1 + BASE_MONTHS), 1) - 9 * 3_600_000).toISOString();
}
