import { db } from "./db";
import { fetchArticle, fetchListPage, sleep } from "./okky/client";
import type { OkkyListItem } from "./okky/parse";

/** 요청 사이 간격(ms). OKKY robots.txt의 Crawl-delay(1초)보다 넉넉하게. */
export const DELAY_MS = Number(process.env.CRAWL_DELAY_MS ?? 2000);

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

/** 본문이 아직 없고 실패 기록도 없는 글 id (최신순) */
export async function pendingDetailIds(limit: number): Promise<number[]> {
  const { data, error } = await db()
    .from("articles")
    .select("id")
    .is("detail_fetched_at", null)
    .is("detail_error", null)
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => Number(r.id));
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
 * 증분 수집 (Cron용): 1페이지부터 내려가며 새 글이 없는 페이지를 만나면 멈춤.
 * 그다음 남은 시간 동안 본문이 없는 글의 본문을 채운다.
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
    if (fresh.length === 0 || p >= page.totalPages) break;
    await sleep(DELAY_MS);
  }
  let details = 0;
  const ids = await pendingDetailIds(100);
  for (const id of ids) {
    if (Date.now() + DELAY_MS + 5000 > deadline) break;
    await sleep(DELAY_MS);
    await collectDetail(id);
    details++;
  }
  const result = { pages, newCount, details, at: new Date().toISOString() };
  await setState("last_incremental", result);
  return result;
}
