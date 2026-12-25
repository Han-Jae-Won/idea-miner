/**
 * 통찰 화면의 계산. 글·불편 문장·외주 공고·공모전·내 노트를 분야(classify.ts 의 TOPICS)로 묶어 서로 견준다.
 * LLM 없이 건수와 기준값만 쓰고, 어떤 신호가 왜 켜졌는지 화면에서 숫자로 확인할 수 있게 한다.
 */
import type { BidRow } from "./bids";
import { OPEN_DAYS_WITHOUT_CLOSE } from "./bids";
import { classify } from "./classify";
import type { MergedContest } from "./contests";

export const RECENT_MONTHS = 3;
export const BASE_MONTHS = 12;

export const INTERESTED = 55; // 관심도 50이 보통 (트렌드 화면과 같은 값)
const MIN_INTEREST_POSTS = 5;
export const FEW_POSTS = 20; // 관심도를 계산한 글이 이보다 적으면 우연일 수 있다고 표시한다
const MIN_PAINS = 3;
export const PAIN_MARGIN = 1.2; // 불편을 적은 비율이 평균의 이 배수를 넘어야 켠다 (평균 언저리는 우연일 수 있다)
export const MIN_BIDS = 3;
export const RISING = 3; // 비중이 이만큼(%p) 넘게 늘면 붐비기 시작한 것으로 본다

export const SIGNAL_LABEL = {
  interest: "인기",
  room: "빈자리",
  pain: "불편",
  bid: "외주",
  contest: "공모전",
} as const;
export type Signal = keyof typeof SIGNAL_LABEL;
export const SIGNALS = Object.keys(SIGNAL_LABEL) as Signal[];

export type TrendRow = {
  topic: string;
  recent_cnt: number;
  base_cnt: number;
  recent_total: number;
  base_total: number;
  interest: number | null;
  interest_cnt: number;
};
export type PainPost = { id: number; title: string; topics: string[]; pains: string[] };
export type Bid = Pick<BidRow, "id" | "title" | "agency" | "demand_org" | "budget" | "notice_at" | "close_at" | "url" | "topics">;

export type TopicInsight = {
  topic: string;
  posts: number;
  /** 글 비중 변화 (%p) */
  change: number;
  interest: number | null;
  /** 관심도를 계산한 글이 적음 */
  few: boolean;
  painPosts: PainPost[];
  /** 글 100개 중 불편을 적은 글 */
  painRate: number;
  bids: Bid[];
  contests: MergedContest[];
  on: Record<Signal, boolean>;
  score: number;
};

export function isOpenBid(b: Pick<Bid, "close_at" | "notice_at">, now: number): boolean {
  if (b.close_at) return Date.parse(b.close_at) > now;
  return b.notice_at !== null && Date.parse(b.notice_at) > now - OPEN_DAYS_WITHOUT_CLOSE * 86_400_000;
}

/** 서비스를 만들어 낼 수 있는 공모전. 개발·AI·창업으로 분류됐어도 영상·이미지 공모전은 뺀다. */
export function isBuildContest(c: Pick<MergedContest, "title" | "interests">): boolean {
  if (!c.interests.includes("dev_ai_startup")) return false;
  return !(c.interests.includes("video") || c.interests.includes("image")) || /개발(?!\s?협력)|해커톤/.test(c.title);
}

export function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  return [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
}

/** pains 는 추이와 같은 기간(최근 + 이전)의 글, bids 와 contests 는 접수 중인 것만 넣는다. */
export function topicInsights(input: { trends: TrendRow[]; pains: PainPost[]; bids: Bid[]; contests: MergedContest[] }) {
  const { trends, pains, bids, contests } = input;
  const total = Number(trends[0]?.recent_total ?? 0) + Number(trends[0]?.base_total ?? 0);
  const avgPainRate = total ? (pains.length / total) * 100 : 0;
  const roomLimit = median(trends.map((t) => Number(t.recent_cnt)));
  const contestTopics = contests.map((c) => ({ c, topics: classify({ title: c.title }).topics }));

  const topics = trends.map((t): TopicInsight => {
    const posts = Number(t.recent_cnt);
    const all = posts + Number(t.base_cnt);
    const painPosts = pains.filter((p) => p.topics.includes(t.topic));
    const painRate = all ? (painPosts.length / all) * 100 : 0;
    const topicBids = bids.filter((b) => b.topics.includes(t.topic));
    const topicContests = contestTopics.filter((x) => x.topics.includes(t.topic)).map((x) => x.c);
    const interest = t.interest === null || Number(t.interest_cnt) < MIN_INTEREST_POSTS ? null : Number(t.interest);
    const on: Record<Signal, boolean> = {
      interest: interest !== null && interest >= INTERESTED,
      room: posts <= roomLimit,
      pain: painPosts.length >= MIN_PAINS && painRate > avgPainRate * PAIN_MARGIN,
      bid: topicBids.length >= MIN_BIDS,
      contest: topicContests.length > 0,
    };
    return {
      topic: t.topic,
      posts,
      change: share(posts, t.recent_total) - share(t.base_cnt, t.base_total),
      interest,
      few: Number(t.interest_cnt) < FEW_POSTS,
      painPosts,
      painRate,
      bids: topicBids,
      contests: topicContests,
      on,
      score: SIGNALS.filter((s) => on[s]).length,
    };
  });
  // 신호 수가 같으면 관심도를 믿을 만한 분야, 관심도가 높은 분야, 글이 적은 분야부터
  topics.sort((a, b) => b.score - a.score || Number(a.few) - Number(b.few) || (b.interest ?? 0) - (a.interest ?? 0) || a.posts - b.posts);
  return { topics, avgPainRate, roomLimit };
}

/**
 * 분야를 대표해 보여 줄 불편 글. 분야는 본문까지 보고 붙어서 곁가지 이야기인 글이 섞이므로,
 * 제목이 이 분야인 글, 불편 문장이 이 분야인 글, 붙은 분야가 적은 글 순으로 고른다.
 */
export function typicalPain(t: Pick<TopicInsight, "topic" | "painPosts">): PainPost | undefined {
  const about = (text: string) => classify({ title: text }).topics.includes(t.topic);
  const rank = (p: PainPost) => (about(p.title) ? 0 : about(p.pains[0]) ? 10 : 20) + p.topics.length / 100;
  return [...t.painPosts].sort((a, b) => rank(a) - rank(b))[0];
}

/**
 * 만드는 쪽(글)과 돈 내는 쪽(외주 공고)의 분야 구성. 글은 본문까지, 공고는 제목만 보고 분야를 붙여서
 * 한 건에 붙는 분야 수가 다르므로, 붙은 분야 전체를 100으로 놓고 비교한다.
 */
export function supplyDemand(topics: Pick<TopicInsight, "topic" | "posts" | "bids">[]) {
  const posts = topics.reduce((s, t) => s + t.posts, 0);
  const bids = topics.reduce((s, t) => s + t.bids.length, 0);
  return topics
    .map((t) => {
      const supply = share(t.posts, posts);
      const demand = share(t.bids.length, bids);
      return { topic: t.topic, supply, demand, gap: demand - supply };
    })
    .sort((a, b) => b.gap - a.gap);
}

/** 여러 기관이 따로 맡기는 시스템. q = 앱 검색에 넣어 이미 만든 글이 있는지 세는 말 */
export const SYSTEMS: { name: string; q: string; re: RegExp }[] = [
  { name: "학사·학습 관리", q: "학사", re: /학사(?!관학교)(?!\s?연계)|LMS|학습\s?관리|대학.*종합정보시스템/i },
  { name: "성과 관리", q: "성과관리", re: /성과\s?관리/ },
  { name: "산학협력 관리", q: "산학협력", re: /산학협력\s?(통합|플랫폼|관리)/ },
  { name: "홈페이지 개편", q: "홈페이지", re: /홈페이지|누리집|웹\s?사이트/ },
  { name: "학생 역량·진로 관리", q: "역량", re: /역량\s?(관리|통합|시스템)|통합역량|진로|전공탐색/ },
  { name: "상담·챗봇", q: "챗봇", re: /상담|챗봇/ },
  { name: "예약", q: "예약", re: /예약/ },
  { name: "통합 관제", q: "관제", re: /관제/ },
  { name: "민원 응대", q: "민원", re: /민원|대민/ },
  { name: "업무 자동화(RPA)", q: "RPA", re: /RPA|업무\s?자동화/i },
  { name: "회의록·의정 기록", q: "회의록", re: /회의록|의정/ },
];
const MIN_ORGS = 3;

/** 구축·개발 공고에서 서로 다른 기관 3곳 이상이 맡긴 시스템 */
export function repeatedSystems(bids: Bid[]) {
  return SYSTEMS.map(({ name, q, re }) => {
    const found = bids.filter((b) => re.test(b.title));
    const orgs = new Set(found.map((b) => b.demand_org ?? b.agency ?? b.id));
    const budgets = found.flatMap((b) => (b.budget ? [b.budget] : []));
    return { name, q, orgs: orgs.size, budget: budgets.length ? median(budgets) : null, example: found[0] ?? null };
  })
    .filter((s) => s.orgs >= MIN_ORGS)
    .sort((a, b) => b.orgs - a.orgs);
}

export type Deadline = { key: string; type: "contest" | "bid"; title: string; url: string; at: number; prize: string | null; budget: number | null };
const SMALL_BUDGET = 100_000_000; // 혼자나 작은 팀이 살펴볼 만한 크기

/** 마감이 가까운 공모전과 1억 원 이하 구축 공고. 한쪽이 목록을 다 차지하지 않게 종류마다 max 개까지만 */
export function deadlines(bids: Bid[], contests: MergedContest[], now: number, max = 4): Deadline[] {
  const b = bids.flatMap((x): Deadline[] => {
    if (!x.close_at || !x.budget || x.budget > SMALL_BUDGET) return [];
    return [{ key: `b${x.id}`, type: "bid", title: x.title, url: x.url ?? "", at: Date.parse(x.close_at), prize: null, budget: x.budget }];
  });
  const c = contests.flatMap((x): Deadline[] => {
    if (!x.end_date) return [];
    return [{ key: `c${x.id}`, type: "contest", title: x.title, url: x.url, at: Date.parse(`${x.end_date}T23:59:59+09:00`), prize: x.prize_total ?? x.prize_first, budget: null }];
  });
  const soon = (xs: Deadline[]) => xs.filter((x) => x.at > now).sort((p, q) => p.at - q.at).slice(0, max);
  return [...soon(b), ...soon(c)].sort((p, q) => p.at - q.at);
}

function share(part: number, whole: number): number {
  return Number(whole) ? (Number(part) / Number(whole)) * 100 : 0;
}
