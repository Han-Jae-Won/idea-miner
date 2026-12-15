import { parseArticle, parseListPage } from "./parse";

export const OKKY_BASE = "https://okky.kr";
/** 정체를 밝히는 User-Agent (브라우저 흉내 X) */
export const USER_AGENT =
  process.env.OKKY_USER_AGENT ?? "idea-miner/0.1 (personal research bot; +https://github.com/Han-Jae-Won/idea-miner)";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type HttpError = Error & { notFound?: boolean; fatal?: boolean };

/**
 * 페이지를 받아 parse 한다. OKKY는 가끔 200 응답인데도 데이터가 빠진 껍데기 HTML을 주므로
 * (서버 쪽 데이터 로딩 실패로 보임) 파싱 실패도 일시적 오류로 보고 기다렸다가 다시 시도한다.
 */
async function fetchParsed<T>(path: string, parse: (html: string) => T, retries = 4): Promise<T> {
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
