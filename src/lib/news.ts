import { classify } from "./classify";
import { decodeEntities, type PolicyItem } from "./korea/client";

/**
 * 뉴스에서 아이디어의 실마리가 되는 문장을 고른다. LLM 없이 단어로 판단한다.
 * 규칙을 바꾸면 CLUE_VERSION 을 올린다. 매일 수집할 때 저장된 뉴스에도 다시 적용된다.
 */
export const CLUE_VERSION = 1;

/** 화면에 보이는 순서이자 고르는 순서 */
export const CLUE_LABEL = {
  pain: "풀 문제",
  rule: "바뀌는 제도",
  money: "지원·모집",
  data: "열린 데이터",
} as const;
export type ClueKind = keyof typeof CLUE_LABEL;
export type Clue = { kind: ClueKind; text: string };

const CLUE_RULES: Record<ClueKind, RegExp> = {
  // 누가 무엇 때문에 힘든지
  pain: /불편|번거로|사각지대|어려움(?:을|이)|어려[웠워운]|부담(?:을|이|도)\s?(?:덜|줄|낮|완화|경감|커|크|컸|느|호소)|부족(?:해|하|으로|했|한)|피해(?:가|를|도)\s?(?:입|급증|늘|증가|막|줄|예방|호소)|(?:사고|사기|범죄|고립|질환)(?:가|이|를|도)?\s?(?:급증|늘어|증가|잇따)|일일이|직접\s?(?:방문|찾아가)|복잡(?:한|하|해)|헷갈|몰라서/,
  // 새 의무나 절차가 생기면 그것을 돕는 도구가 필요해진다
  rule: /의무화|의무적으로|의무가|(?:법|시행령|시행규칙|(?<!구)제도|기준|규정|지침|고시)[^.]{0,20}(?:개정|신설|시행|도입|바뀌|달라|폐지|강화|완화)|(?:부터|내년|올해)[^.]{0,40}(?:시행|도입|적용|폐지|신설|의무|달라지|바뀌|구분하)/,
  money: /(?:지원금|보조금|바우처|장려금|지원\s?사업|공모|융자|사업화|창업\s?자금|상금)[^.]{0,60}(?:신청|접수|모집|지급|지원|선정)|(?:참여|지원)\s?(?:기업|팀|창업자|소상공인|청년)[^.]{0,20}(?:모집|선발)/,
  data: /공공\s?데이터|오픈\s?api|open\s?api|(?:데이터|정보|api|자료)(?:를|을|도)?\s?(?:민간에\s?|국민에게\s?)?(?:전면\s?|추가\s?)?(?:개방|공개)/i,
};

/** 사진 설명, 문의처, 글쓴이 표시, 저작권 안내처럼 기사 내용이 아닌 줄 */
const NOT_CONTENT = /문의\s?[:：(]|☎|\(\d{2,3}-\d{3,4}|\d{2,3}-\d{3,4}-\d{4}|사진\s?[=:]|\(사진|ⓒ|저작권|무단|출처\s?[:：=]|정책브리핑\s?(?:정책기자|www)|자료를\s?이용|제공\s?자료|^\s*[<[(].*[>\])]\s*$/;

/** 나라 살림·경제 전망 이야기는 개인이 서비스로 풀 문제가 아니다 */
const MACRO = /국정|성장률|양극화|재정\s?(?:적자|건전|부담|여력)|통상|관세|외교|안보|구조적\s?모순|국제\s?정세|금융\s?시장/;
/** 이미 지나간 제도 이야기 */
const PAST = /한\s?바\s?있다|지난\s?20\d\d년/;

const NOT_CLUE: Partial<Record<ClueKind, RegExp>> = { pain: MACRO, rule: PAST };

const MIN_LENGTH = 20;
const MAX_LENGTH = 180;

/** HTML 본문 → 문단마다 줄을 바꾼 글 */
export function plainText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|figcaption|table)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<\s*(?:br|\/p|\/div|\/li|\/h\d)\b[^>]*>/gi, "\n")
      .replace(/<\/?[a-z][^>]*>/gi, " "),
  )
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function sentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[다요][.!?])\s+/)
    .map((s) => s.replace(/^[\s\-–—•·*■□▶▷●○◆◇◎△▲▴※ㅇ]+/u, "").trim())
    .filter((s) => /[다요][.!?]?["”'’]?$/.test(s)) // 소제목 말고 끝맺은 문장만
    .filter((s) => s.length >= MIN_LENGTH && s.length <= MAX_LENGTH && !NOT_CONTENT.test(s));
}

/** 종류마다 가장 앞에 나온 문장 하나씩. 한 문장은 한 번만 쓴다. */
export function extractClues(text: string): Clue[] {
  const all = sentences(text);
  const out: Clue[] = [];
  for (const kind of Object.keys(CLUE_RULES) as ClueKind[]) {
    const found = all.find((s) => CLUE_RULES[kind].test(s) && !NOT_CLUE[kind]?.test(s) && !out.some((c) => c.text === s));
    if (found) out.push({ kind, text: found });
  }
  return out;
}

export type NewsRow = {
  id: string;
  title: string;
  subtitle: string | null;
  org: string | null;
  url: string;
  published_at: string;
  body_text: string;
  topics: string[];
  clues: Clue[];
  clue_kinds: ClueKind[];
  clue_version: number;
};

/** 제목·부제·본문에서 계산하는 칸 */
export function newsFacts(n: Pick<NewsRow, "title" | "subtitle" | "body_text">): Pick<NewsRow, "topics" | "clues" | "clue_kinds" | "clue_version"> {
  const clues = extractClues(n.body_text);
  return {
    topics: classify({ title: [n.title, n.subtitle].filter(Boolean).join("\n") }).topics, // 본문은 온갖 낱말이 섞여 제목과 부제만 본다
    clues,
    clue_kinds: clues.map((c) => c.kind),
    clue_version: CLUE_VERSION,
  };
}

/** "12/24/2026 10:00:00" (KST) → ISO. 모르는 모양이면 null */
export function usDateToIso(s: string | undefined): string | null {
  const m = s?.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const d = new Date(`${m[3]}-${m[1]}-${m[2]}T${m[4] ?? "00"}:${m[5] ?? "00"}:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const BODY_MAX = 10_000;

/** API 항목 → 저장할 행. 제목·링크·날짜가 없거나 삭제된 글이면 null */
export function toNewsRow(it: PolicyItem): NewsRow | null {
  const title = plainText(it.Title ?? "").replace(/\n/g, " ");
  const url = decodeEntities(it.OriginalUrl ?? "").trim();
  const published = usDateToIso(it.ApproveDate) ?? usDateToIso(it.ModifyDate);
  if (!it.NewsItemId || !title || !/^https?:\/\//.test(url) || !published || it.ContentsStatus === "D") return null;
  const base = {
    title,
    subtitle: [it.SubTitle1, it.SubTitle2, it.SubTitle3].map((s) => plainText(s ?? "").replace(/\n/g, " ")).filter(Boolean).join(" / ") || null,
    body_text: plainText(it.DataContents ?? "").slice(0, BODY_MAX),
  };
  return { id: it.NewsItemId, ...base, org: it.MinisterCode || null, url, published_at: published, ...newsFacts(base) };
}

/** 공모전·외주를 하는 사람과 닿는 소식의 종류 */
export const APPLY_LABEL = { contest: "공모", bid: "외주" } as const;
export type ApplyKind = keyof typeof APPLY_LABEL;

const APPLY_RULES: Record<ApplyKind, RegExp> = {
  contest: /공모(?!형|주|펀드)|경진대회|해커톤|창업|사업화/,
  bid: /입찰|조달청|조달\s?시장|나라장터|하도급|납품\s?대금|프리랜서|(?<!연구)용역|(?:공공|정부)\s?(?:sw|소프트웨어)|소프트웨어\s?사업/i,
};
/** 지방정부나 건설사가 낼 공모, 집·공사 이야기, 회의 발언은 개인이 신청할 일이 아니다 */
const NOT_APPLY = /대통령|지방정부에|지자체|후보지|산단|주택|택지|공사|철도|반도체|농어촌|대출|펀드/;

/** 제목과 부제만 본다. 본문에는 지난 공모 이야기가 많이 섞인다 */
export function applyKind(n: Pick<NewsRow, "title" | "subtitle">): ApplyKind | null {
  const text = `${n.title} ${n.subtitle ?? ""}`;
  if (NOT_APPLY.test(text)) return null;
  return (Object.keys(APPLY_RULES) as ApplyKind[]).find((k) => APPLY_RULES[k].test(text)) ?? null;
}
