import { classify } from "./classify";
import type { G2bItem } from "./g2b/client";

/** 어떤 일을 맡기는 공고인가. 아이디어 찾기에는 새로 만드는 일(build)이 가장 쓸모 있다. */
export const WORK_LABEL = {
  build: "새로 만들기",
  maintain: "관리·고치기",
  plan: "계획 세우기",
  other: "기타",
} as const;
export type Work = keyof typeof WORK_LABEL;

export type BidRow = {
  id: string;
  ord: number;
  title: string;
  agency: string | null;
  demand_org: string | null;
  budget: number | null;
  notice_kind: string | null;
  notice_at: string | null;
  close_at: string | null;
  url: string | null;
  info_biz: boolean;
  work: Work;
  topics: string[];
};

const SOFTWARE =
  /소프트웨어|(^|[^a-z])s\/?w([^a-z]|$)|홈페이지|누리집|웹\s?(사이트|서비스|페이지|기반)|모바일|(^|[^가-힣])(앱|어플)|애플리케이션|플랫폼|포털|챗봇|인공지능|(^|[^a-z])(ai|llm|isp|ismp|erp|db)([^a-z]|$)|빅데이터|데이터베이스|데이터\s?(구축|분석|수집|개방)|메타버스|디지털\s?트윈|클라우드|정보화|정보\s?시스템|전산\s?시스템|(관리|통합|지원|예약|업무|행정|안내|관제|검색|학습|서비스)\s?시스템\s?(구축|개발|고도화|개선|개편|재구축|유지|운영|기능)/i;

/** 제목에 "플랫폼", "AI" 등이 들어 있어도 소프트웨어 일이 아닌 공고 (예: 소프트웨어센터 청소용역) */
const NOT_SOFTWARE = /청소(?!년)|폐기물\s?(처리|수거|운반)|환경\s?미화|경비\s?용역|행사\s?대행|건립\s?공사|캐스팅|(?<!부트)캠프/;

/** 정보화사업으로 표시됐거나 제목이 소프트웨어 일로 보이는 공고만 모은다 */
export function isSoftwareBid(it: G2bItem): boolean {
  const title = it.bidNtceNm ?? "";
  return it.infoBizYn === "Y" || (SOFTWARE.test(title) && !NOT_SOFTWARE.test(title));
}

/** 마감일이 안 적힌 공고는 올라온 지 이만큼 지나기 전까지 접수 중으로 본다 (bid_facets 함수와 같은 값) */
export const OPEN_DAYS_WITHOUT_CLOSE = 14;

export function workOf(title: string): Work {
  if (/감리|컨설팅|타당성|연구\s?용역|전략\s?계획|(^|[^a-z])(isp|ismp|pmo|bpr)([^a-z]|$)/i.test(title)) return "plan";
  if (/유지\s?(보수|관리)\s*(용역|사업|위탁)*[^가-힣]*$|제3자\s?단가\s?\(유지/.test(title)) return "maintain";
  if (/구축|고도화|개편|제작|개발|구현|개선|기능\s?(추가|보강|강화)|전환/.test(title)) return "build";
  if (/유지\s?(보수|관리)|운영|위탁|관리/.test(title)) return "maintain";
  return "other";
}

/** "2026-12-24 10:00:00" (KST) → ISO. 모르는 모양이면 null */
export function kstToIso(s: string | null | undefined): string | null {
  const m = s?.trim().match(/^(\d{4})-?(\d{2})-?(\d{2})(?:[ T]?(\d{2}):?(\d{2}))?/);
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] ?? "00"}:${m[5] ?? "00"}:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function amount(...values: (string | null | undefined)[]): number | null {
  for (const v of values) {
    const n = Math.round(Number(String(v ?? "").replaceAll(",", "")));
    if (n > 0) return n;
  }
  return null;
}

const text = (s: string | null | undefined) => s?.trim() || null;

/** API 항목 → 저장할 행. 담당자 이름·전화·이메일은 저장하지 않는다. */
export function toBidRow(it: G2bItem): BidRow | null {
  const id = text(it.bidNtceNo);
  const title = text(it.bidNtceNm);
  if (!id || !title) return null;
  return {
    id,
    ord: Number(it.bidNtceOrd) || 0,
    title,
    agency: text(it.ntceInsttNm),
    demand_org: text(it.dminsttNm),
    budget: amount(it.asignBdgtAmt, it.presmptPrce),
    notice_kind: text(it.ntceKindNm),
    notice_at: kstToIso(it.bidNtceDt),
    close_at: kstToIso(it.bidClseDt),
    url: text(it.bidNtceDtlUrl) ?? text(it.bidNtceUrl),
    info_biz: it.infoBizYn === "Y",
    work: workOf(title),
    topics: classify({ title }).topics,
  };
}

/** 같은 공고번호는 차수(정정·취소 등)가 가장 높은 것만 남긴다. known = 이미 저장된 차수 */
export function latestOnly(rows: BidRow[], known: Map<string, number> = new Map()): BidRow[] {
  const best = new Map<string, BidRow>();
  for (const r of rows) {
    if (r.ord < (known.get(r.id) ?? -1)) continue;
    const prev = best.get(r.id);
    if (!prev || r.ord >= prev.ord) best.set(r.id, r);
  }
  return [...best.values()];
}

/** 12억 3,400만원 / 4,500만원 */
export function formatWon(n: number | null): string {
  if (n === null) return "금액 미정";
  const man = Math.round(n / 10_000);
  if (man < 1) return `${n.toLocaleString("ko-KR")}원`;
  const eok = Math.floor(man / 10_000);
  const rest = man % 10_000;
  return `${[eok && `${eok.toLocaleString("ko-KR")}억`, rest && `${rest.toLocaleString("ko-KR")}만`].filter(Boolean).join(" ")}원`;
}
