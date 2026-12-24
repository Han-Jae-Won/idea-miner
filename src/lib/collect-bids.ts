import { isSoftwareBid, latestOnly, toBidRow, type BidRow } from "./bids";
import { getState, setState } from "./collect";
import { db } from "./db";
import { fetchServiceBids, PAGE_ROWS } from "./g2b/client";

const DAY = 86_400_000;
/** 한 번에 조회할 기간 (API 한도는 7일). 짧게 잘라야 시간이 모자라도 받은 데까지 진행 상황이 남는다 */
const WINDOW = 2 * DAY;
/** 처음에 이만큼 지난 공고까지 거슬러 올라가며 채운다 */
const BACKFILL_DAYS = 180;

export type BidState = {
  at: string;
  newCount: number;
  /** 여기까지의 공고는 빠짐없이 받았다 */
  coveredTo: string;
  /** 여기부터의 공고를 받았다 (지난 공고 채우기 진행 상황) */
  coveredFrom: string;
};

async function save(rows: BidRow[]): Promise<number> {
  let fresh = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const { data, error } = await db().from("bids").select("id,ord").in("id", [...new Set(chunk.map((r) => r.id))]);
    if (error) throw error;
    const known = new Map((data ?? []).map((r) => [r.id as string, r.ord as number]));
    const latest = latestOnly(chunk, known);
    if (latest.length === 0) continue;
    const now = new Date().toISOString();
    const { error: e2 } = await db().from("bids").upsert(latest.map((r) => ({ ...r, updated_at: now })), { onConflict: "id" });
    if (e2) throw e2;
    fresh += latest.filter((r) => !known.has(r.id)).length;
  }
  return fresh;
}

/** from~to 에 올라온 공고를 모두 받는다. 시간이 모자라면 done=false (받은 데까지는 저장됨) */
async function collectWindow(from: Date, to: Date, deadline: number) {
  let newCount = 0;
  let seen = 0;
  for (let page = 1; ; page++) {
    if (Date.now() > deadline) return { done: false, newCount, seen };
    const { items, total } = await fetchServiceBids(from, to, page);
    seen += items.length;
    newCount += await save(items.filter(isSoftwareBid).map(toBidRow).filter((r) => r !== null));
    if (items.length === 0 || page * PAGE_ROWS >= total) return { done: true, newCount, seen };
  }
}

/**
 * 하루 한 번: 지난번 이후 올라온 공고를 받고, 남은 시간에는 더 오래된 공고를 이틀씩 채운다.
 * 오류가 나면 거기까지의 진행 상황만 남고 다음 날 이어서 한다.
 */
export async function collectBids(opts: { deadlineMs: number }) {
  // 한 요청이 최대 20초 걸릴 수 있어 그만큼 일찍 새 요청을 멈춘다
  const deadline = Date.now() + opts.deadlineMs - 20_000;
  const now = new Date();
  const prev = await getState<BidState>("bids");
  let newCount = 0;
  let seen = 0;

  // 정정·취소 공고와 늦게 등록된 공고를 놓치지 않게 하루 겹쳐서 받는다
  let from = prev ? new Date(Date.parse(prev.coveredTo) - DAY) : new Date(now.getTime() - WINDOW);
  let state: BidState | null = prev;
  while (from < now) {
    const to = new Date(Math.min(from.getTime() + WINDOW, now.getTime()));
    const r = await collectWindow(from, to, deadline);
    newCount += r.newCount;
    seen += r.seen;
    if (!r.done) return { newCount, seen, done: false, state };
    state = { at: now.toISOString(), newCount, coveredTo: to.toISOString(), coveredFrom: state?.coveredFrom ?? from.toISOString() };
    await setState("bids", state);
    from = to;
  }

  const oldest = now.getTime() - BACKFILL_DAYS * DAY;
  while (state && Date.parse(state.coveredFrom) > oldest && Date.now() < deadline) {
    const to = new Date(state.coveredFrom);
    const start = new Date(to.getTime() - WINDOW);
    const r = await collectWindow(start, to, deadline);
    newCount += r.newCount;
    seen += r.seen;
    if (!r.done) break;
    state = { ...state, newCount, coveredFrom: start.toISOString() };
    await setState("bids", state);
  }
  return { newCount, seen, done: true, state };
}
