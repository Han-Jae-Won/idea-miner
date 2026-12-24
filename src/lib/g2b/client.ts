/**
 * 나라장터 입찰공고정보서비스 (조달청 공식 오픈API, 이용허락범위 제한 없음)
 * https://www.data.go.kr/data/15129394/openapi.do
 * - 한 번에 조회할 수 있는 기간은 7일까지 (2026-11-10 변경)
 * - 개발계정은 하루 1,000번까지 호출 가능
 */
const ENDPOINT = "https://apis.data.go.kr/1230000/ad/BidPublicInfoService02/getBidPblancListInfoServcPPSSrch02";
export const PAGE_ROWS = 500;

export type G2bItem = Record<string, string | null | undefined>;

/** API가 오류라고 답한 경우. 키가 섞인 요청 주소는 메시지에 넣지 않는다. */
export class G2bError extends Error {}

/** 포털은 인코딩된 키와 디코딩된 키를 둘 다 보여 주므로 어느 쪽을 넣어도 되게 한다. */
export function normalizeKey(raw: string): string {
  const key = raw.trim();
  return /%[0-9a-f]{2}/i.test(key) ? decodeURIComponent(key) : key;
}

/** Date → KST 기준 "YYYYMMDDHHmm" */
export function g2bDate(d: Date): string {
  return new Date(d.getTime() + 9 * 3_600_000).toISOString().replace(/\D/g, "").slice(0, 12);
}

/** 응답 본문 해석. 인증 오류는 type=json 이어도 XML로 올 수 있다. */
export function parseResponse(text: string): { items: G2bItem[]; total: number } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    const msg = text.match(/<(?:returnAuthMsg|errMsg|resultMsg)>([^<]+)</)?.[1] ?? text.replace(/<[^>]+>/g, " ").trim().slice(0, 100);
    throw new G2bError(`나라장터 API 오류: ${msg || "빈 응답"}`);
  }
  const root = json as Record<string, { header?: { resultCode?: string; resultMsg?: string }; body?: { items?: unknown; totalCount?: unknown } }>;
  const res = root.response ?? Object.values(root ?? {})[0];
  const header = res?.header;
  if (header?.resultCode !== "00" || !res.body) {
    throw new G2bError(`나라장터 API 오류: ${header?.resultCode ?? "?"} ${header?.resultMsg ?? "알 수 없는 응답"}`);
  }
  // 결과가 없으면 items 가 빈 문자열, 한 건이면 배열이 아닌 객체로 오기도 한다
  const raw = res.body.items;
  const inner = raw && typeof raw === "object" && !Array.isArray(raw) && "item" in raw ? (raw as { item: unknown }).item : raw;
  const items = (Array.isArray(inner) ? inner : inner && typeof inner === "object" ? [inner] : []) as G2bItem[];
  return { items, total: Number(res.body.totalCount) || 0 };
}

/** 공고 게시일시가 from~to 인 용역 공고 한 페이지 */
export async function fetchServiceBids(from: Date, to: Date, page: number) {
  const key = process.env.DATA_GO_KR_KEY;
  if (!key) throw new G2bError("DATA_GO_KR_KEY 환경변수가 필요합니다");
  const params = new URLSearchParams({
    serviceKey: normalizeKey(key),
    pageNo: String(page),
    numOfRows: String(PAGE_ROWS),
    inqryDiv: "1", // 공고게시일시 기준
    inqryBgnDt: g2bDate(from),
    inqryEndDt: g2bDate(to),
    type: "json",
  });
  const res = await fetch(`${ENDPOINT}?${params}`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  const text = await res.text();
  if (!res.ok) throw new G2bError(`나라장터 API 오류: HTTP ${res.status}`);
  return parseResponse(text);
}
