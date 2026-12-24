/** contest-crawler 저장소가 매일 채우는 공모전 데이터 (contests_open 뷰 = 접수 중, 사이트 간 중복 제거) */
export type ContestRow = {
  id: number;
  source: string;
  title: string;
  host: string | null;
  interests: string[];
  target: string | null;
  start_date: string | null;
  end_date: string | null;
  url: string;
  first_seen_at: string;
  d_day: number | null;
  prize_first: string | null;
  prize_total: string | null;
};

export const INTEREST_LABEL = {
  dev_ai_startup: "개발·AI·창업",
  naming_slogan: "네이밍·슬로건",
  video: "영상",
  image: "이미지·디자인",
} as const;
export type Interest = keyof typeof INTEREST_LABEL;

export const SOURCE_LABEL = {
  linkareer: "링커리어",
  wevity: "위비티",
  contestkorea: "콘테스트코리아",
  thinkcontest: "씽굿",
} as const;
export type Source = keyof typeof SOURCE_LABEL;

/**
 * 자격요건 필터 = "내가 지원할 수 있는 공모전".
 * 사이트마다 표기가 달라(중학생·고등학생 / 청소년) 묶어서 보고, "제한 없음"은 어느 대상을 골라도 포함한다.
 */
export const ELIGIBLE_LABEL = {
  general: "일반인",
  univ: "대학(원)생",
  teen: "청소년",
  child: "어린이",
  open: "제한 없음만",
} as const;
export type Eligible = keyof typeof ELIGIBLE_LABEL;

const ELIGIBLE_PATTERN: Record<Exclude<Eligible, "open">, RegExp> = {
  general: /일반인/,
  univ: /대학생|대학원생/,
  teen: /청소년|중학생|고등학생/,
  child: /어린이|초등학생|유치원/,
};

export function isEligible(target: string | null, who: Eligible): boolean {
  if (!target) return false;
  if (target === "제한 없음") return true;
  return who !== "open" && ELIGIBLE_PATTERN[who].test(target);
}

export function dDayLabel(d: number | null): string {
  if (d === null) return "마감 미정";
  if (d < 0) return "마감됨";
  return d === 0 ? "오늘 마감" : `D-${d}`;
}

const DAY_MS = 86_400_000;

/** 한국 날짜로 마감일까지 남은 날 (contests_open 뷰의 d_day 와 같은 계산). 지났으면 음수 */
export function daysLeft(endDate: string | null, now: Date): number | null {
  if (!endDate) return null;
  const today = new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
  return Math.round((Date.parse(endDate) - Date.parse(today)) / DAY_MS);
}

/** 크롤링한 주소이므로 http(s)만 링크로 쓴다 */
export function safeUrl(url: string): string | undefined {
  return /^https?:\/\//i.test(url) ? url : undefined;
}

/** 같은 공모전으로 묶인 다른 글 (화면에서 링크로 남겨, 잘못 묶여도 찾아갈 수 있게 한다) */
export type MergedContest = ContestRow & { others: Pick<ContestRow, "id" | "source" | "title" | "url">[] };

const SAME_TITLE = 0.8;
/** 어느 공모전 제목에나 있어 비교에 도움이 안 되는 말 */
const GENERIC = /공모전|공모|경진대회|경연대회|콘테스트|참가자|참여자|모집|선발/g;
/** (가칭), (내용수정), [총상금 1,000만원], (~01/03)처럼 안내만 담은 괄호. 주최가 적힌 괄호는 구분에 필요해 남긴다 */
const NOTICE = /[([][^()[\]]*(?:가칭|수정|총상금|~\s*\d)[^()[\]]*[)\]]/g;

function titleParts(title: string) {
  const text = title.normalize("NFKC").toLowerCase().replace(NOTICE, " ");
  const key = text.replace(GENERIC, " ").replace(/[^0-9a-z가-힣]/g, "");
  const grams = new Set<string>();
  for (let i = 0; i < key.length - 1; i++) grams.add(key.slice(i, i + 2));
  return { full: text.replace(/[^0-9a-z가-힣]/g, ""), grams, numbers: new Set(text.match(/\d+/g) ?? []) };
}
type TitleParts = ReturnType<typeof titleParts>;

const within = <T>(a: Set<T>, b: Set<T>) => [...a].every((v) => b.has(v));

function sameTitle(a: TitleParts, b: TitleParts): boolean {
  if (a.full === b.full) return true;
  // 7기/8기, 유형1/유형2처럼 숫자가 서로 다르면 다른 공모전이다
  if (!within(a.numbers, b.numbers) && !within(b.numbers, a.numbers)) return false;
  const [small, large] = a.grams.size <= b.grams.size ? [a.grams, b.grams] : [b.grams, a.grams];
  if (small.size < 5) return false; // 너무 짧은 제목은 우연히 겹치기 쉽다
  return [...small].filter((g) => large.has(g)).length / small.size >= SAME_TITLE;
}

/** 위비티는 목록의 D-day로 마감일을 계산해 하루 어긋날 때가 있으므로 하루 차이까지 같은 날로 본다 */
function sameDeadline(a: string | null, b: string | null): boolean {
  if (!a || !b) return a === b;
  return Math.abs(Date.parse(a) - Date.parse(b)) <= DAY_MS;
}

/**
 * contests_open 뷰는 제목과 마감일이 똑같은 글만 합친다. 여기서는 제목이 조금 다르거나
 * 마감일이 하루 어긋난 글까지 한 건으로 묶는다. 입력 순서는 대표 글 기준으로 유지한다.
 */
export function mergeContests(rows: ContestRow[]): MergedContest[] {
  const groups: { row: ContestRow; parts: TitleParts }[][] = [];
  for (const row of rows) {
    const item = { row, parts: titleParts(row.title) };
    const group = groups.find((g) =>
      g.some((m) => sameDeadline(m.row.end_date, row.end_date) && sameTitle(m.parts, item.parts)),
    );
    if (group) group.push(item);
    else groups.push([item]);
  }

  const order = new Map(rows.map((r, i) => [r.id, i]));
  return groups
    .map((group) => {
      const members = group.map((m) => m.row);
      // 마감일이 정확하고 주최가 적힌 글을 대표로 쓴다
      const score = (r: ContestRow) => (r.source === "wevity" ? 0 : 2) + (r.host ? 1 : 0);
      const [main, ...rest] = [...members].sort((a, b) => score(b) - score(a) || a.id - b.id);
      const pick = (k: "host" | "target" | "start_date" | "prize_first" | "prize_total") =>
        main[k] ?? rest.find((r) => r[k])?.[k] ?? null;
      return {
        ...main,
        host: pick("host"),
        target: pick("target"),
        start_date: pick("start_date"),
        prize_first: pick("prize_first"),
        prize_total: pick("prize_total"),
        interests: [...new Set([main, ...rest].flatMap((r) => r.interests))],
        first_seen_at: members.map((r) => r.first_seen_at).sort()[0],
        others: rest.map(({ id, source, title, url }) => ({ id, source, title, url })),
      };
    })
    .sort((a, b) => order.get(a.id)! - order.get(b.id)!);
}
