/**
 * OKKY 페이지(Next.js App Router) HTML에서 RSC 페이로드(self.__next_f.push)를 꺼내
 * 목록/상세 데이터를 JSON으로 파싱한다. OKKY의 /api/* 는 robots.txt에서 막혀 있으므로
 * 공개 HTML 페이지만 사용한다.
 */

export type OkkyListItem = {
  id: number;
  title: string;
  authorId: number | null;
  authorNickname: string | null;
  tags: string[];
  viewCount: number | null;
  noteCount: number | null;
  scrapCount: number | null;
  voteCount: number | null;
  coverImage: string | null;
  createdAt: string | null; // ISO, +09:00
};

export type OkkyListPage = {
  items: OkkyListItem[];
  page: number; // 1부터
  totalPages: number;
  totalElements: number;
};

export type OkkyDetail = OkkyListItem & {
  bodyHtml: string;
  bodyText: string;
};

/** HTML 안의 self.__next_f.push([1,"..."]) 문자열들을 이어붙인 RSC 스트림 */
export function decodeRsc(html: string): string {
  const re = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;
  let out = "";
  for (const m of html.matchAll(re)) out += JSON.parse(m[1]) as string;
  return out;
}

/** text[start] 가 '{' 또는 '[' 일 때 짝이 맞는 끝까지 잘라 JSON.parse */
export function parseJsonAt<T = unknown>(text: string, start: number): T {
  const open = text[start];
  if (open !== "{" && open !== "[") throw new Error(`JSON 시작이 아님: ${open}`);
  let depth = 0;
  let inStr = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (c === "\\") i++;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (depth === 0) return JSON.parse(text.slice(start, i + 1)) as T;
    }
  }
  throw new Error("JSON 끝을 찾지 못함");
}

/** OKKY의 "2026-12-15T16:36:44" (KST, 타임존 없음) → ISO +09:00 */
export function kstToIso(s: unknown): string | null {
  if (typeof s !== "string" || !s) return null;
  return /[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}+09:00`;
}

type RawArticle = {
  id: number;
  title: string;
  displayAuthor?: { id?: number; nickname?: string } | null;
  tags?: { name: string }[] | null;
  viewCount?: number;
  noteCount?: number;
  scrapCount?: number;
  voteCount?: number;
  coverImagePath?: string | null;
  dateCreated?: string;
  content?: { text?: string } | null;
};

function toItem(a: RawArticle): OkkyListItem {
  return {
    id: a.id,
    title: a.title,
    authorId: a.displayAuthor?.id ?? null,
    authorNickname: a.displayAuthor?.nickname ?? null,
    tags: (a.tags ?? []).map((t) => t.name),
    viewCount: a.viewCount ?? null,
    noteCount: a.noteCount ?? null,
    scrapCount: a.scrapCount ?? null,
    voteCount: a.voteCount ?? null,
    coverImage: a.coverImagePath ?? null,
    createdAt: kstToIso(a.dateCreated),
  };
}

export function parseListPage(html: string): OkkyListPage {
  const rsc = decodeRsc(html);
  const idx = rsc.indexOf('{"content":[');
  if (idx < 0) throw new Error("목록 데이터(content)를 찾지 못함 — 페이지 구조가 바뀌었을 수 있음");
  const page = parseJsonAt<{
    content: RawArticle[];
    number: number;
    totalPages: number;
    totalElements: number;
  }>(rsc, idx);
  return {
    items: page.content.map(toItem),
    page: page.number + 1,
    totalPages: page.totalPages,
    totalElements: page.totalElements,
  };
}

/** RSC 텍스트 청크 "<hex id>:T<hex 바이트 길이>,<내용>" 에서 내용 꺼내기 */
function resolveTextChunk(rsc: string, ref: string): string | null {
  const id = ref.replace(/^\$/, "");
  const m = new RegExp(`(?:^|[\\n}\\]"])${id}:T([0-9a-f]+),`).exec(rsc);
  if (!m) return null;
  const startIdx = m.index + m[0].length;
  const len = parseInt(m[1], 16);
  const bytes = Buffer.from(rsc.slice(startIdx, startIdx + len), "utf8");
  return bytes.subarray(0, len).toString("utf8");
}

export function htmlToText(html: string): string {
  return html
    .replace(/<(br|\/p|\/div|\/li|\/h\d)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseArticle(html: string, id: number): OkkyDetail {
  const rsc = decodeRsc(html);
  const marker = `"articleId":${id},`;
  const at = rsc.indexOf(marker);
  if (at < 0) throw new Error("상세 데이터(articleId)를 찾지 못함");
  const r = rsc.indexOf('"result":{', at);
  if (r < 0) throw new Error("상세 데이터(result)를 찾지 못함");
  const raw = parseJsonAt<RawArticle>(rsc, r + '"result":'.length);
  let body = raw.content?.text ?? "";
  if (body.startsWith("$")) body = resolveTextChunk(rsc, body) ?? "";
  return { ...toItem(raw), bodyHtml: body, bodyText: htmlToText(body) };
}
