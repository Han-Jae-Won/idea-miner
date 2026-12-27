import type { NewsItemRow } from "@/components/news-item";
import { TOPICS } from "./classify";
import type { NewsState } from "./collect-news";
import { db } from "./db";
import { applyKind, CLUE_LABEL, type ApplyKind, type ClueKind, type NewsRow } from "./news";
import { likePattern } from "./search-params";

/**
 * 뉴스 화면의 데이터 경계.
 * 바깥 API 수집(src/lib/korea/client.ts, src/lib/collect-news.ts)과
 * 화면 표시(src/app/news/page.tsx) 사이를 분리해 두어,
 * API 활용신청이나 저장 구조 변경 시 이 파일만 바꾸면 된다.
 */
export const NEWS_PAGE_SIZE = 20;
const LIMIT = 1000;
export const NEWS_SELECT_COLUMNS = "id,title,org,url,published_at,topics,clues,clue_kinds";

export type NewsQuery = {
  q: string;
  clue: string;
  topic: string;
  savedOnly: boolean;
  page: number;
};

export type NewsPageData = {
  rows: (NewsItemRow & { saved: boolean })[];
  totalCount: number;
  page: number;
  lastPage: number;
  topics: { name: string; cnt: number }[];
  clueCounts: Record<string, number>;
  savedCount: number;
  run?: NewsState;
};

export async function loadNewsPageData(input: NewsQuery): Promise<NewsPageData> {
  let query = db()
    .from("news")
    .select(`${NEWS_SELECT_COLUMNS},saved_news(news_id)`)
    .order("published_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMIT);
  const p = likePattern(input.q);
  if (p) query = query.or(`title.ilike.%${p}%,subtitle.ilike.%${p}%,body_text.ilike.%${p}%`);

  const [list, last] = await Promise.all([query, db().from("crawl_state").select("value").eq("key", "news").maybeSingle()]);
  if (list.error) throw list.error;

  const raw = (list.data ?? []) as unknown as (NewsItemRow & { saved_news: { news_id: string } | null })[];
  const all = raw.map((n) => ({ ...n, saved: n.saved_news !== null }));
  const savedCount = all.filter((n) => n.saved).length;
  const basePool = input.savedOnly ? all.filter((n) => n.saved) : all;

  const hasClue = (n: NewsItemRow, c: string) => (c === "all" ? true : c ? n.clue_kinds.includes(c as ClueKind) : n.clue_kinds.length > 0);
  const inTopic = input.topic ? basePool.filter((n) => n.topics.includes(input.topic)) : basePool;
  const inClue = basePool.filter((n) => hasClue(n, input.clue));
  const found = inTopic.filter((n) => hasClue(n, input.clue));

  const clueCounts: Record<string, number> = {};
  for (const c of ["", ...Object.keys(CLUE_LABEL), "all"]) {
    clueCounts[c] = inTopic.filter((n) => hasClue(n, c)).length;
  }

  const topics = Object.keys(TOPICS)
    .map((name) => ({ name, cnt: inClue.filter((n) => n.topics.includes(name)).length }))
    .filter((t) => t.cnt > 0 || t.name === input.topic)
    .sort((a, b) => b.cnt - a.cnt);

  const lastPage = Math.max(1, Math.ceil(found.length / NEWS_PAGE_SIZE));
  const page = Math.min(lastPage, Math.max(1, input.page || 1));
  const rows = found.slice((page - 1) * NEWS_PAGE_SIZE, page * NEWS_PAGE_SIZE);

  return {
    rows,
    totalCount: found.length,
    page,
    lastPage,
    topics,
    clueCounts,
    savedCount,
    run: last.data?.value as NewsState | undefined,
  };
}

const APPLY_DAYS = 30;
const APPLY_MAX = 3;
export type ApplyNewsRow = Pick<NewsRow, "id" | "title" | "subtitle" | "url" | "published_at"> & { kind: ApplyKind };

/** 홈 카드에 보일, 공모·외주와 닿는 최근 소식 몇 건. 이미 모은 뉴스에서 고르기만 하고, 읽지 못하면 홈을 막지 않고 비운다 */
export async function loadApplyNews(now: Date): Promise<ApplyNewsRow[]> {
  const { data } = await db()
    .from("news")
    .select("id,title,subtitle,url,published_at")
    .gte("published_at", new Date(now.getTime() - APPLY_DAYS * 86_400_000).toISOString())
    .order("published_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMIT);
  return ((data ?? []) as Omit<ApplyNewsRow, "kind">[])
    .flatMap((n) => {
      const kind = applyKind(n);
      return kind ? [{ ...n, kind }] : [];
    })
    .slice(0, APPLY_MAX);
}
