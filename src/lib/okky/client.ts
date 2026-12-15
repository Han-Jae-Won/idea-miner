import { parseArticle, parseListPage } from "./parse";

export const OKKY_BASE = "https://okky.kr";
/** 정체를 밝히는 User-Agent (브라우저 흉내 X) */
export const USER_AGENT =
  process.env.OKKY_USER_AGENT ?? "idea-miner/0.1 (personal research bot; +https://github.com/Han-Jae-Won/idea-miner)";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchHtml(path: string, retries = 3): Promise<string> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(OKKY_BASE + path, {
        // 주의: Accept: text/html 을 보내면 데이터가 빠진 스트리밍 껍데기 HTML이 옴 → */* 사용
        headers: { "User-Agent": USER_AGENT, Accept: "*/*" },
        cache: "no-store",
      });
      if (res.status === 404) throw Object.assign(new Error(`404 ${path}`), { notFound: true });
      if (res.status === 429 || res.status >= 500) throw new Error(`${res.status} ${path}`);
      if (!res.ok) throw Object.assign(new Error(`${res.status} ${path}`), { fatal: true });
      return await res.text();
    } catch (e) {
      lastErr = e;
      const err = e as { notFound?: boolean; fatal?: boolean };
      if (err.notFound || err.fatal) throw e;
      await sleep(5000 * 2 ** attempt); // 5s, 10s, 20s
    }
  }
  throw lastErr;
}

export async function fetchListPage(page: number) {
  return parseListPage(await fetchHtml(`/events/promote?page=${page}`));
}

export async function fetchArticle(id: number) {
  return parseArticle(await fetchHtml(`/articles/${id}`), id);
}
