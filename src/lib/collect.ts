import { classify, CLASSIFIER_VERSION } from "./classify";
import { db } from "./db";
import { fetchArticle, fetchListPage, sleep } from "./okky/client";
import type { OkkyListItem } from "./okky/parse";

/** 요청 사이 간격(ms). OKKY robots.txt의 Crawl-delay(1초)보다 넉넉하게. */
export const DELAY_MS = Number(process.env.CRAWL_DELAY_MS ?? 3000);

/** 본문까지 받는 종류. 교육·공모전·취업 등 광고성 글은 목록만 저장한다. */
export const DETAIL_KINDS = ["project", "other"];

/** 이 기간 안에 올라온 글은 매일 목록을 다시 읽어 조회수·댓글 수를 갱신한다. */
const REFRESH_DAYS = 7;

function listRow(it: OkkyListItem) {
  return {
    id: it.id,
    title: it.title,
    author_id: it.authorId,
    author_nickname: it.authorNickname,
    tags: it.tags,
    view_count: it.viewCount,
    note_count: it.noteCount,
    scrap_count: it.scrapCount,
    vote_count: it.voteCount,
    cover_image: it.coverImage,
    created_at: it.createdAt,
    updated_at: new Date().toISOString(),
  };
}

/** 목록 항목 upsert (본문 컬럼은 건드리지 않음). 새로 들어온 id 목록을 돌려준다. */
export async function upsertListItems(items: OkkyListItem[]): Promise<number[]> {
  if (items.length === 0) return [];
  const ids = items.map((i) => i.id);
  const { data: existing, error: e1 } = await db().from("articles").select("id").in("id", ids);
  if (e1) throw e1;
  const known = new Set((existing ?? []).map((r) => Number(r.id)));
  const { error } = await db().from("articles").upsert(items.map(listRow), { onConflict: "id" });
  if (error) throw error;
  return ids.filter((id) => !known.has(id));
}

/** 실패 기록 지우기 → 다음 수집 때 다시 시도 */
export async function clearDetailErrors() {
  const { error } = await db().from("articles").update({ detail_error: null }).is("detail_fetched_at", null).not("detail_error", "is", null);
  if (error) throw error;
}

/** 본문 하나 수집해서 저장 */
export async function collectDetail(id: number): Promise<"ok" | "gone" | "error"> {
  const now = new Date().toISOString();
  try {
    const d = await fetchArticle(id);
    const { error } = await db()
      .from("articles")
      .update({
        ...listRow(d),
        body_html: d.bodyHtml,
        body_text: d.bodyText,
        ...classify({ title: d.title, tags: d.tags, bodyText: d.bodyText }),
        detail_fetched_at: now,
        detail_error: null,
      })
      .eq("id", id);
    if (error) throw error;
    return "ok";
  } catch (e) {
    const err = e as Error & { notFound?: boolean; fatal?: boolean };
    // 403 등 차단 응답이면 글마다 실패로 적지 말고 전체를 멈춘다
    if (err.fatal) throw e;
    await db()
      .from("articles")
      .update({ detail_fetched_at: err.notFound ? now : null, detail_error: String(err.message).slice(0, 500) })
      .eq("id", id);
    return err.notFound ? "gone" : "error";
  }
}

/**
 * 본문이 아직 없고 실패 기록도 없는 글 id (최신순).
 * onlyKinds 를 주면 그 종류만, 적힌 순서대로 채운다 (예: project 먼저, 그다음 other).
 */
export async function pendingDetailIds(limit: number, onlyKinds: string[] = []): Promise<number[]> {
  const base = () =>
    db().from("articles").select("id").is("detail_fetched_at", null).is("detail_error", null);
  if (onlyKinds.length === 0) {
    const { data, error } = await base().order("id", { ascending: false }).limit(limit);
    if (error) throw error;
    return (data ?? []).map((r) => Number(r.id));
  }
  const ids: number[] = [];
  for (const kind of onlyKinds) {
    if (ids.length >= limit) break;
    const q = kind === "other" ? base().or("kind.is.null,kind.eq.other") : base().eq("kind", kind);
    const { data, error } = await q.order("id", { ascending: false }).limit(limit - ids.length);
    if (error) throw error;
    ids.push(...(data ?? []).map((r) => Number(r.id)));
  }
  return ids;
}

/**
 * 분류가 안 됐거나 옛 규칙으로 분류된 글을 다시 분류한다 (네트워크 요청 없음).
 * 처리한 개수를 돌려준다.
 */
export async function reclassify(opts: { batch?: number; deadlineMs?: number } = {}): Promise<number> {
  const batch = opts.batch ?? 500;
  const deadline = Date.now() + (opts.deadlineMs ?? Infinity);
  let done = 0;
  while (Date.now() < deadline) {
    const { data, error } = await db()
      .from("articles")
      .select("id,title,tags,body_text")
      .lt("classifier_version", CLASSIFIER_VERSION)
      .order("id", { ascending: false })
      .limit(batch);
    if (error) throw error;
    if (!data || data.length === 0) break;
    const rows = data.map((r) => ({
      id: r.id as number,
      title: r.title as string,
      ...classify({ title: r.title, tags: r.tags, bodyText: r.body_text }),
    }));
    const { error: e2 } = await db().from("articles").upsert(rows, { onConflict: "id" });
    if (e2) throw e2;
    done += rows.length;
  }
  return done;
}

export async function getState<T>(key: string): Promise<T | null> {
  const { data, error } = await db().from("crawl_state").select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  return (data?.value as T) ?? null;
}

export async function setState(key: string, value: unknown) {
  const { error } = await db()
    .from("crawl_state")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw error;
}

/**
 * 증분 수집 (Cron용): 1페이지부터 내려가며 새 글이 없고 최근 7일보다 오래된 페이지를 만나면 멈춤
 * (목록을 다시 읽으면서 최근 글의 조회수도 갱신된다).
 * 그다음 새 글을 제목으로 먼저 분류하고, 남은 시간 동안 사이드프로젝트·기타 글의 본문을 채운다.
 */
export async function collectIncremental(opts: { maxPages?: number; deadlineMs: number }) {
  const deadline = Date.now() + opts.deadlineMs;
  const maxPages = opts.maxPages ?? 10;
  let newCount = 0;
  let pages = 0;
  for (let p = 1; p <= maxPages && Date.now() < deadline; p++) {
    const page = await fetchListPage(p);
    pages++;
    const fresh = await upsertListItems(page.items);
    newCount += fresh.length;
    const newest = Math.max(...page.items.map((i) => (i.createdAt ? Date.parse(i.createdAt) : 0)));
    const old = newest < Date.now() - REFRESH_DAYS * 86_400_000;
    if ((fresh.length === 0 && old) || p >= page.totalPages) break;
    await sleep(DELAY_MS);
  }
  // 규칙이 바뀐 직후에는 다시 분류할 글이 많으므로 시간을 제한한다 (최신 글부터 처리됨)
  let classified = await reclassify({ deadlineMs: Math.min(8_000, Math.max(0, deadline - Date.now())) });
  let details = 0;
  const ids = await pendingDetailIds(100, DETAIL_KINDS);
  for (const id of ids) {
    if (Date.now() + DELAY_MS + 5000 > deadline) break;
    await sleep(DELAY_MS);
    await collectDetail(id);
    details++;
  }
  classified += await reclassify({ deadlineMs: Math.max(0, deadline - Date.now() - 2000) });
  const result = { pages, newCount, details, classified, at: new Date().toISOString() };
  await setState("last_incremental", result);
  return result;
}
