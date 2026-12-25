import { getState, setState } from "./collect";
import { db } from "./db";
import { fetchPolicyNews, WINDOW_DAYS } from "./korea/client";
import { CLUE_VERSION, newsFacts, toNewsRow, type NewsRow } from "./news";

const DAY = 86_400_000;
/** 처음에 이만큼 지난 뉴스까지 거슬러 올라가며 채운다 */
const BACKFILL_DAYS = 90;
/** 요청 하나가 걸릴 수 있는 시간. 마감이 이보다 가까우면 새 요청을 하지 않는다 */
const REQUEST_MS = 16_000;
const RECOMPUTE_BATCH = 200;

export type NewsState = {
  at: string;
  /** 여기까지의 뉴스는 빠짐없이 받았다 (KST 날짜 "YYYYMMDD") */
  coveredTo: string;
  /** 여기부터의 뉴스를 받았다 (지난 뉴스 채우기 진행 상황) */
  coveredFrom: string;
};

/** Date → KST 날짜 "YYYYMMDD" */
export function kstDay(d: Date): string {
  return new Date(d.getTime() + 9 * 3_600_000).toISOString().slice(0, 10).replaceAll("-", "");
}

export function addDays(day: string, n: number): string {
  const t = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(4, 6)) - 1, Number(day.slice(6, 8)));
  return new Date(t + n * DAY).toISOString().slice(0, 10).replaceAll("-", "");
}

async function save(from: string, to: string): Promise<number> {
  const rows = (await fetchPolicyNews(from, to)).map(toNewsRow).filter((r) => r !== null);
  const unique = [...new Map(rows.map((r) => [r.id, r])).values()];
  if (unique.length === 0) return 0;
  const now = new Date().toISOString();
  const { error } = await db().from("news").upsert(unique.map((r) => ({ ...r, updated_at: now })), { onConflict: "id" });
  if (error) throw error;
  return unique.length;
}

/** 옛 규칙으로 고른 실마리를 다시 고른다 (네트워크 요청 없음) */
async function recompute(deadline: number): Promise<number> {
  let done = 0;
  while (Date.now() < deadline) {
    const { data, error } = await db().from("news").select("id,title,subtitle,org,url,published_at,body_text").lt("clue_version", CLUE_VERSION).limit(RECOMPUTE_BATCH);
    if (error) throw error;
    if (data.length === 0) break;
    const rows = (data as Omit<NewsRow, "topics" | "clues" | "clue_kinds" | "clue_version">[]).map((r) => ({ ...r, ...newsFacts(r) }));
    const { error: e2 } = await db().from("news").upsert(rows, { onConflict: "id" });
    if (e2) throw e2;
    done += rows.length;
  }
  return done;
}

/** 하루 한 번: 지난번 이후 나온 뉴스를 받고, 남은 시간에는 더 오래된 뉴스를 사흘씩 채운다. */
export async function collectNews(opts: { deadlineMs: number }) {
  const deadline = Date.now() + opts.deadlineMs - REQUEST_MS;
  const now = new Date();
  const today = kstDay(now);
  const prev = await getState<NewsState>("news");
  const recomputed = await recompute(deadline);
  let state = prev;
  let saved = 0;

  // 고쳐 올린 기사와 늦게 등록된 기사를 놓치지 않게 하루 겹쳐서 받는다
  let from = prev ? addDays(prev.coveredTo, -1) : addDays(today, 1 - WINDOW_DAYS);
  while (from <= today) {
    if (Date.now() > deadline) return { saved, recomputed, done: false, state };
    const end = addDays(from, WINDOW_DAYS - 1);
    const to = end < today ? end : today;
    saved += await save(from, to);
    state = { at: now.toISOString(), coveredTo: to, coveredFrom: state?.coveredFrom ?? from };
    await setState("news", state);
    from = addDays(to, 1);
  }

  const oldest = addDays(today, -BACKFILL_DAYS);
  while (state && state.coveredFrom > oldest && Date.now() < deadline) {
    const to = addDays(state.coveredFrom, -1);
    const start = addDays(to, 1 - WINDOW_DAYS);
    saved += await save(start, to);
    state = { ...state, coveredFrom: start };
    await setState("news", state);
  }
  return { saved, recomputed, done: true, state };
}
