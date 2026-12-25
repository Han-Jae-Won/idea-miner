import { excerpt, onePerAuthor, serviceLink, type PromptPost, type PromptSource } from "./benchmark-prompt";
import { formatWon, type BidRow } from "./bids";
import type { ContestRow } from "./contests";
import { db, type ArticleRow } from "./db";
import { formatDate } from "./format";
import { ideaTerms } from "./ideas";
import { CLUE_LABEL, type NewsRow } from "./news";

const MAX_POSTS = 8;
const CANDIDATES = MAX_POSTS * 5; // 같은 사람 글과 테스터 모집 글을 빼고도 남도록 넉넉히
const MAX_PAINS = 8;
const MAX_BIDS = 5;
const EXCERPT = 200;
const DETAIL_EXCERPT = 1200;
const RECENT_MONTHS = 3;
const BASE_MONTHS = 12;

/** 품앗이로 조회수가 높아 "많이 본 글"에서 뺀다 (is_tester_post 함수와 같은 규칙) */
const TESTER = /테스터|비공개\s?테스트|클로즈드\s?테스트|맞테스트|품앗이/;

const POST_COLUMNS = "id,title,author_id,created_at,view_count,body_text,pains";
type Post = Pick<ArticleRow, "id" | "title" | "author_id" | "created_at" | "view_count" | "body_text" | "pains">;

const okkyUrl = (id: number) => `https://okky.kr/articles/${id}`;

function toPromptPost(p: Post): PromptPost {
  return {
    title: p.title,
    date: formatDate(p.created_at),
    views: p.view_count ?? 0,
    okkyUrl: okkyUrl(p.id),
    link: serviceLink(p.body_text),
    excerpt: excerpt(p.body_text, EXCERPT),
  };
}

const uniquePains = (posts: Pick<Post, "pains">[]) => [...new Set(posts.flatMap((p) => p.pains))].slice(0, MAX_PAINS);

/** 아이디어 문장과 낱말이 겹치는 글 (아이디어 노트의 "비슷한 글"과 같은 방식) */
async function similarPosts(text: string, except?: Post): Promise<Post[]> {
  const terms = ideaTerms(text);
  if (terms.length === 0) return [];
  const found = await db().rpc("similar_articles", { terms, max_count: CANDIDATES });
  if (found.error) throw found.error;
  const ids = (found.data as { id: number }[]).map((r) => r.id).filter((id) => id !== except?.id);
  if (ids.length === 0) return [];
  const { data, error } = await db().from("articles").select(POST_COLUMNS).in("id", ids);
  if (error) throw error;
  const posts = (data as Post[]).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); // 비슷한 순서 유지
  return onePerAuthor(posts, except?.author_id).slice(0, MAX_POSTS);
}

export async function ideaSource(idea: string): Promise<PromptSource> {
  const posts = await similarPosts(idea);
  return { kind: "idea", subject: idea, posts: posts.map(toPromptPost), pains: uniquePains(posts), bids: [] };
}

/** 공고·공모전 제목에 늘 나와서 비슷한 글을 찾는 데 방해되는 말 */
const NOTICE_WORDS = /\d+(년도?|차|회|기)?|용역|사업|구축|고도화|유지\s?(보수|관리)|개발|제작|개선|개편|위탁|운영|시스템|재공고|긴급|공모전?|경진대회|해커톤|참가자|모집/g;

/** 없는 공고면 null */
export async function bidSource(id: string): Promise<PromptSource | null> {
  const { data, error } = await db().from("bids").select("title,agency,demand_org,budget,topics").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const bid = data as Pick<BidRow, "title" | "agency" | "demand_org" | "budget" | "topics">;
  const posts = await similarPosts(bid.title.replace(NOTICE_WORDS, " "));
  const org = bid.demand_org ?? bid.agency;
  return {
    kind: "bid",
    subject: bid.title,
    facts: [org && `맡긴 기관: ${org}`, `예산: ${formatWon(bid.budget)}`, bid.topics.length > 0 && `분야: ${bid.topics.join(", ")}`].filter((f) => typeof f === "string"),
    posts: posts.map(toPromptPost),
    pains: uniquePains(posts),
    bids: [],
  };
}

/** 없는 공모전이면 null */
export async function contestSource(id: number): Promise<PromptSource | null> {
  const { data, error } = await db().from("contests").select("title,host,target,end_date,url,prize_total").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const c = data as Pick<ContestRow, "title" | "host" | "target" | "end_date" | "url" | "prize_total">;
  const posts = await similarPosts(c.title.replace(NOTICE_WORDS, " "));
  return {
    kind: "contest",
    subject: c.title,
    facts: [
      c.host && `주최: ${c.host}`,
      c.end_date && `마감: ${c.end_date}`,
      c.target && `자격: ${c.target}`,
      c.prize_total && `총상금: ${c.prize_total}`,
      `공고: ${c.url}`,
    ].filter((f) => typeof f === "string"),
    posts: posts.map(toPromptPost),
    pains: uniquePains(posts),
    bids: [],
  };
}

/** 정책뉴스 제목에 늘 나와서 비슷한 글을 찾는 데 방해되는 말 */
const NEWS_WORDS = /\d+(년도?|월|일|차|회|명|개|만|억|조|%)?|정부|정책|국민|대통령|장관|추진|지원|확대|강화|개선|시행|도입|본격|전국|내년|올해|부터|위한|대책|방안|계획|발표/g;

/** 없는 뉴스면 null */
export async function newsSource(id: string): Promise<PromptSource | null> {
  const { data, error } = await db().from("news").select("title,subtitle,org,url,published_at,body_text,clues").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const n = data as Pick<NewsRow, "title" | "subtitle" | "org" | "url" | "published_at" | "body_text" | "clues">;
  const posts = await similarPosts(n.title.replace(NEWS_WORDS, " "));
  return {
    kind: "news",
    subject: n.title,
    facts: [
      n.subtitle,
      `출처: ${["정책브리핑", n.org, formatDate(n.published_at)].filter(Boolean).join(", ")}`,
      `원문: ${n.url}`,
      ...n.clues.map((c) => `${CLUE_LABEL[c.kind]}: ${c.text}`),
      n.body_text && `내용: ${excerpt(n.body_text, DETAIL_EXCERPT)}`,
    ].filter((f): f is string => Boolean(f)),
    posts: posts.map(toPromptPost),
    pains: uniquePains(posts),
    bids: [],
  };
}

/** 없는 글이면 null */
export async function postSource(id: number): Promise<PromptSource | null> {
  const { data, error } = await db().from("articles").select(POST_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const post = data as Post;
  const similar = await similarPosts(post.title, post);
  return {
    kind: "post",
    subject: post.title,
    detail: { excerpt: excerpt(post.body_text, DETAIL_EXCERPT), link: serviceLink(post.body_text), okkyUrl: okkyUrl(id) },
    posts: similar.map(toPromptPost),
    pains: uniquePains([post, ...similar]),
    bids: [],
  };
}

type TopicRow = { topic: string; recent_cnt: number; base_cnt: number; recent_total: number; base_total: number; interest: number | null };

export async function topicSource(topic: string): Promise<PromptSource> {
  const since = new Date();
  since.setFullYear(since.getFullYear() - 1);
  const [popular, painful, bids, trends] = await Promise.all([
    db()
      .from("articles")
      .select(POST_COLUMNS)
      .eq("kind", "project")
      .contains("topics", [topic])
      .gte("created_at", since.toISOString())
      .order("view_count", { ascending: false, nullsFirst: false })
      .limit(CANDIDATES),
    db()
      .from("articles")
      .select("pains")
      .eq("kind", "project")
      .contains("topics", [topic])
      .neq("pains", "{}")
      .order("created_at", { ascending: false, nullsFirst: false })
      .limit(MAX_PAINS),
    db()
      .from("bids")
      .select("title,agency,demand_org,budget")
      .or("notice_kind.is.null,notice_kind.not.like.*취소*")
      .eq("work", "build")
      .contains("topics", [topic])
      .order("notice_at", { ascending: false, nullsFirst: false })
      .limit(MAX_BIDS),
    db().rpc("topic_share_trends", { recent_months: RECENT_MONTHS, base_months: BASE_MONTHS, only_kind: "project" }),
  ]);
  for (const r of [popular, painful, bids, trends]) if (r.error) throw r.error;

  const posts = onePerAuthor((popular.data as Post[]).filter((p) => !TESTER.test(p.title))).slice(0, MAX_POSTS);
  const row = (trends.data as TopicRow[]).find((t) => t.topic === topic);
  return {
    kind: "topic",
    subject: topic,
    stats: row && topicStats(row),
    posts: posts.map(toPromptPost),
    pains: uniquePains(painful.data as Pick<Post, "pains">[]),
    bids: (bids.data as { title: string; agency: string | null; demand_org: string | null; budget: number | null }[]).map((b) => ({
      title: b.title,
      org: b.demand_org ?? b.agency,
      budget: formatWon(b.budget),
    })),
  };
}

function topicStats(t: TopicRow): string {
  const share = (n: number, total: number) => `${Number(total) ? Math.round((Number(n) / Number(total)) * 100) : 0}%`;
  return [
    `- 최근 ${RECENT_MONTHS}개월에 올라온 사이드프로젝트 글: ${t.recent_cnt}개`,
    `- 전체 사이드프로젝트 글에서 차지하는 비중: 이전 ${BASE_MONTHS}개월 ${share(t.base_cnt, t.base_total)}, 최근 ${RECENT_MONTHS}개월 ${share(t.recent_cnt, t.recent_total)}`,
    t.interest !== null && `- 관심도: ${t.interest} (같은 달 글끼리 비교한 조회수 순위, 0~100이고 50이 보통)`,
  ]
    .filter(Boolean)
    .join("\n");
}
