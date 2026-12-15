import { parseArticle, parseListPage } from "./parse";

export const OKKY_BASE = "https://okky.kr";
/** 정체를 밝히는 User-Agent (브라우저 흉내 X) */
export const USER_AGENT =
  process.env.OKKY_USER_AGENT ?? "idea-miner/0.1 (personal research bot; +https://github.com/Han-Jae-Won/idea-miner)";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type HttpError = Error & { notFound?: boolean; fatal?: boolean; blocked?: boolean };

/**
 * 403 = OKKY가 요청이 많다고 잠시 막은 것으로 보고, 우회하지 않고 오래 쉬었다가 다시 시도한다.
 * (2026-12-15: GitHub Actions에서 약 1,500건 요청 후 403, 같은 글이 다른 곳에서는 정상)
 * 이만큼 쉬어도 계속 막히면 멈춘다.
 */
// Vercel 함수(최대 60초)에서는 기다리지 않고 바로 멈춤
// NO_BLOCK_WAIT=1 (매시간 조금씩 수집)이면 기다리지 않고 다음 실행으로 넘김
const BLOCK_WAITS_MS = process.env.VERCEL || process.env.NO_BLOCK_WAIT ? [] : [5, 15, 30].map((m) => m * 60_000);

/**
 * 페이지를 받아 parse 한다. OKKY는 가끔 200 응답인데도 데이터가 빠진 껍데기 HTML을 주므로
 * (서버 쪽 데이터 로딩 실패로 보임) 파싱 실패도 일시적 오류로 보고 기다렸다가 다시 시도한다.
 */
async function fetchParsed<T>(path: string, parse: (html: string) => T, retries = 4): Promise<T> {
  for (let block = 0; ; block++) {
    try {
      return await fetchParsedOnce(path, parse, retries);
    } catch (e) {
      const err = e as HttpError;
      if (!err.blocked || block >= BLOCK_WAITS_MS.length) throw e;
      const wait = BLOCK_WAITS_MS[block];
      console.warn(`  ${err.message} — 차단된 것 같아 ${wait / 60_000}분 쉬고 다시 시도합니다`);
      await sleep(wait);
    }
  }
}

async function fetchParsedOnce<T>(path: string, parse: (html: string) => T, retries: number): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(Math.min(5000 * 2 ** (attempt - 1), 60_000)); // 5s,10s,20s,40s,60s
    try {
      const res = await fetch(OKKY_BASE + path, {
        // 주의: Accept: text/html 을 보내면 데이터가 빠진 껍데기 HTML이 옴 → */* 사용
        headers: { "User-Agent": USER_AGENT, Accept: "*/*" },
        cache: "no-store",
      });
      if (res.status === 404) throw Object.assign(new Error(`404 ${path}`), { notFound: true });
      if (res.status === 403) throw Object.assign(new Error(`403 ${path}`), { fatal: true, blocked: true });
      if (res.status === 429 || res.status >= 500) throw new Error(`${res.status} ${path}`);
      if (!res.ok) throw Object.assign(new Error(`${res.status} ${path}`), { fatal: true });
      return parse(await res.text());
    } catch (e) {
      lastErr = e;
      const err = e as HttpError;
      if (err.notFound || err.fatal) throw e;
      console.warn(`  재시도 ${attempt + 1}/${retries}: ${path} — ${err.message}`);
    }
  }
  throw lastErr;
}

export function fetchListPage(page: number) {
  // 주의: ?page=1 을 붙이면 데이터 없는 껍데기가 옴 → 1페이지는 파라미터 없이
  const path = page <= 1 ? "/events/promote" : `/events/promote?page=${page}`;
  return fetchParsed(path, parseListPage);
}

export function fetchArticle(id: number) {
  return fetchParsed(`/articles/${id}`, (html) => parseArticle(html, id));
}
