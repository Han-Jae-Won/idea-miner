/**
 * 전체 백필: 목록 1페이지 ~ 마지막 페이지를 훑고, 그다음 본문을 하나씩 채운다.
 * 중간에 끊겨도 다시 실행하면 이어서 진행한다 (진행 상태는 Supabase crawl_state에 저장).
 *
 *   npm run backfill            # 목록 + 본문
 *   npm run backfill -- list    # 목록만
 *   npm run backfill -- details # 본문만
 *   npm run backfill -- retry   # 실패했던 본문 다시 시도
 *   npm run backfill -- classify # 분류만 다시 (네트워크 요청 없음)
 *
 * 매시간 조금씩 (GitHub Actions trickle 워크플로):
 *   MAX_DETAILS=50 ONLY_KINDS=project,other NO_BLOCK_WAIT=1 npm run backfill -- details
 *   → 403(차단)이면 실패 없이 조용히 끝내고 다음 시간에 이어서
 *
 * 환경변수: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (.env.local), CRAWL_DELAY_MS(기본 2000)
 */
import { clearDetailErrors, collectDetail, DELAY_MS, reclassify, getState, pendingDetailIds, setState, upsertListItems } from "../src/lib/collect";
import { fetchListPage, sleep } from "../src/lib/okky/client";

const mode = process.argv[2] ?? "all";
let stop = false;
// 선택: 이 시간(분)이 지나면 깔끔하게 멈춤 (GitHub Actions 6시간 제한 대비)
const maxMinutes = Number(process.env.MAX_MINUTES ?? 0);
if (maxMinutes > 0) {
  setTimeout(() => {
    console.log(`\n${maxMinutes}분이 지나 멈춥니다 (다시 실행하면 이어서 진행)`);
    stop = true;
  }, maxMinutes * 60_000).unref();
}
process.on("SIGINT", () => {
  console.log("\n중단 요청 — 현재 요청까지 마치고 멈춥니다 (다시 실행하면 이어서 진행)");
  stop = true;
});

type ListState = { nextPage: number; totalPages: number; done: boolean };

async function backfillList() {
  const state = (await getState<ListState>("backfill_list")) ?? { nextPage: 1, totalPages: 0, done: false };
  if (state.done) {
    console.log("목록 백필은 이미 끝났습니다.");
    return;
  }
  let p = state.nextPage;
  while (!stop) {
    const page = await fetchListPage(p);
    const fresh = await upsertListItems(page.items);
    const done = p >= page.totalPages || page.items.length === 0;
    await setState("backfill_list", { nextPage: p + 1, totalPages: page.totalPages, done });
    console.log(`[목록] ${p}/${page.totalPages} 페이지 · ${page.items.length}건 (신규 ${fresh.length})`);
    if (done) break;
    p++;
    await sleep(DELAY_MS);
  }
  // 백필 도중 새 글이 올라오면 페이지가 밀려 일부 글이 다음 페이지와 겹칠 뿐 빠지지는 않음
  // (최신 글은 Cron 증분 수집이 1페이지부터 채움).
}

const maxDetails = Number(process.env.MAX_DETAILS ?? 0); // 0 = 제한 없음
const onlyKinds = (process.env.ONLY_KINDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

const perHour = Number(process.env.PER_HOUR ?? 0); // 0 = 쉬지 않고 계속

/** PER_HOUR 가 있으면: 한 시간에 그만큼만 받고 다음 정각(시작 기준 1시간 뒤)까지 쉰다 */
async function pacedDetails() {
  while (!stop) {
    const hourStart = Date.now();
    let got: number;
    try {
      got = await backfillDetails(perHour);
    } catch (e) {
      if (!(e as { blocked?: boolean }).blocked) throw e;
      console.log(`OKKY가 지금 막고 있음 (${(e as Error).message}) — 다음 시간에 다시`);
      got = -1;
    }
    if (got === 0) {
      console.log("받을 본문이 더 없습니다.");
      return;
    }
    while (!stop && Date.now() - hourStart < 60 * 60_000) await sleep(30_000);
  }
}

async function backfillDetails(limit = maxDetails): Promise<number> {
  let total = 0;
  while (!stop) {
    if (limit && total >= limit) break;
    const ids = await pendingDetailIds(limit ? Math.min(200, limit - total) : 200, onlyKinds);
    if (ids.length === 0) break;
    for (const id of ids) {
      if (stop) break;
      const r = await collectDetail(id);
      total++;
      if (total % 20 === 0 || r !== "ok") console.log(`[본문] ${total}건 처리 · 방금 ${id} → ${r}`);
      await sleep(DELAY_MS);
    }
  }
  console.log(`[본문] 이번에 ${total}건 처리 (실패한 글은 'retry' 모드로 재시도)`);
  return total;
}

async function main() {
  console.log(`요청 간격 ${DELAY_MS}ms`);
  if (mode === "all" || mode === "list") await backfillList();
  if (mode === "retry") await clearDetailErrors();
  if (mode === "all" || mode === "details" || mode === "retry") {
    if (perHour) await pacedDetails();
    else await backfillDetails();
  }
  const n = await reclassify();
  console.log(`[분류] ${n}건 분류`);
}

main().catch((e) => {
  if ((e as { blocked?: boolean }).blocked && process.env.NO_BLOCK_WAIT) {
    console.log(`OKKY가 지금은 막고 있어서 이번 실행은 여기서 끝냅니다 (${(e as Error).message}). 다음 실행에서 이어갑니다.`);
    process.exit(0);
  }
  console.error(e);
  process.exit(1);
});
