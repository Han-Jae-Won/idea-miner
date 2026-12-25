/**
 * 정책브리핑 정책뉴스 (문화체육관광부 공식 오픈API, 공공누리 1유형 = 출처만 밝히면 이용 가능)
 * https://www.data.go.kr/data/15095335/openapi.do
 * - 기간을 며칠 넘게 잡으면 오류(98)가 나므로 명세의 예시대로 사흘씩 조회한다
 * - 응답은 XML, 개발계정은 하루 1,000번까지 호출 가능
 */
import { normalizeKey } from "../g2b/client";

const ENDPOINT = "https://apis.data.go.kr/1371000/policyNewsService2/policyNewsList2";
/** 한 번에 조회할 날수 (시작일과 종료일 포함) */
export const WINDOW_DAYS = 3;

export type PolicyItem = Record<string, string>;

/** API가 오류라고 답한 경우. 키가 섞인 요청 주소는 메시지에 넣지 않는다. */
export class PolicyNewsError extends Error {}

const ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };

export function decodeEntities(s: string): string {
  return s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
    if (name) return ENTITY[name.toLowerCase()] ?? all;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
  });
}

function fieldText(raw: string): string {
  const cdata = [...raw.matchAll(/<!\[CDATA\[([\s\S]*?)\]\]>/g)];
  return (cdata.length > 0 ? cdata.map((m) => m[1]).join("") : decodeEntities(raw)).trim();
}

export function parsePolicyNews(xml: string): PolicyItem[] {
  const tag = (name: string) => xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1].trim();
  const code = tag("resultCode");
  if (code === "03") return []; // 조회 결과 없음
  if (code === undefined || !/^0+$/.test(code)) {
    const msg = tag("returnAuthMsg") ?? tag("errMsg") ?? tag("resultMsg") ?? xml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
    throw new PolicyNewsError(`정책뉴스 API 오류: ${[code, msg || "빈 응답"].filter(Boolean).join(" ")}`);
  }
  return [...xml.matchAll(/<NewsItem>([\s\S]*?)<\/NewsItem>/g)].map((m) => {
    const item: PolicyItem = {};
    for (const f of m[1].matchAll(/<(\w+)>((?:<!\[CDATA\[[\s\S]*?\]\]>|[^<])*)<\/\1>/g)) item[f[1]] = fieldText(f[2]);
    return item;
  });
}

/** from~to (둘 다 "YYYYMMDD", KST, 양 끝 포함) 에 나온 정책뉴스 */
export async function fetchPolicyNews(from: string, to: string): Promise<PolicyItem[]> {
  const key = process.env.DATA_GO_KR_KEY;
  if (!key) throw new PolicyNewsError("DATA_GO_KR_KEY 환경변수가 필요합니다");
  const params = new URLSearchParams({ serviceKey: normalizeKey(key), startDate: from, endDate: to });
  const res = await fetch(`${ENDPOINT}?${params}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  const text = await res.text();
  if (!res.ok && !text.includes("<")) throw new PolicyNewsError(`정책뉴스 API 오류: HTTP ${res.status}`);
  return parsePolicyNews(text);
}
