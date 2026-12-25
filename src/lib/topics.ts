/**
 * 주제 뽑기의 계산. LLM 없이 topic-parts.ts 의 재료를 이어 붙이고, 모인 글이 이미 하고 있는 조합은 뒤로 미룬다.
 * 같은 날 같은 번째(n) 로 뽑으면 같은 주제가 나와서, 다른 화면에 갔다 돌아와도 그대로 있다.
 */
import { SUBJECTS, SYSTEM_LINES, WAYS, type Subject, type Way } from "./topic-parts";

export const PER_DRAW = 5;

export type TopicPost = { id: number; title: string; tags: string[]; pains: string[]; view_count: number | null };

export type SubjectPick = {
  subject: Subject;
  /** 이 소재를 몇 바퀴째 쓰는지. 바퀴마다 다른 조합을 고른다 */
  round: number;
  posts: TopicPost[];
};

export type Combo = { line: string; who: string; way: Way; out: number; sameWay: number[]; sameOut: number[] };

/** 받침이 있으면 앞의 조사, 없으면 뒤의 조사. 한글로 끝나지 않으면 받침이 없는 것으로 본다 */
export function josa(word: string, withFinal: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code < 11172 && code % 28 > 0 ? withFinal : without);
}

/** 글자마다 고르게 흩어지는 0~1 사이 값 (FNV-1a + 섞기). 같은 글이면 늘 같은 값 */
export function rand(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

export function postsAbout(subject: Pick<Subject, "re">, posts: TopicPost[]): TopicPost[] {
  return posts.filter((p) => subject.re.test([p.title, ...p.tags, ...p.pains].join("\n")));
}

/** 불편을 적은 글이 있거나 비슷한 글이 적은 소재가 앞에 나올 가능성을 높인다 */
function weight(posts: TopicPost[]): number {
  return 1 + (posts.some((p) => p.pains.length > 0) ? 1 : 0) + (posts.length <= 20 ? 1 : 0);
}

/** n번째로 뽑을 소재 count 개. 모든 소재를 한 번씩 쓴 뒤에야 같은 소재가 다시 나온다 */
export function pickSubjects(input: { day: string; n: number; topic: string; posts: TopicPost[]; count: number }): SubjectPick[] {
  const { day, n, topic, posts, count } = input;
  const pool = SUBJECTS.filter((s) => !topic || s.topic === topic).map((subject) => ({ subject, posts: postsAbout(subject, posts) }));
  const size = Math.min(count, topic ? pool.length : count);
  const start = (n - 1) * size;
  const out: SubjectPick[] = [];
  for (let round = Math.floor(start / pool.length); out.length < size; round++) {
    const order = pool
      .map((p) => ({ ...p, key: rand(`${day}|${round}|${p.subject.id}`) ** (1 / weight(p.posts)) }))
      .sort((a, b) => b.key - a.key);
    const from = Math.max(0, start - round * pool.length);
    for (const p of order.slice(from, from + size - out.length)) out.push({ subject: p.subject, round, posts: p.posts });
  }
  return out;
}

/**
 * 소재 하나의 조합을 고른다. 이미 같은 일을 하는 글과 같은 방식을 쓰는 글이 적은 조합부터 쓴다.
 * bodies = 글 번호 → 본문. used = 이번에 이미 고른 방식 (같은 말투가 되풀이되지 않게 뒤로 미룬다)
 */
export function pickCombo(pick: SubjectPick, bodies: Map<number, string>, day: string, used: Way[]): Combo {
  const { subject, round, posts } = pick;
  const texts = posts.map((p) => ({ id: p.id, text: `${p.title}\n${p.tags.join(" ")}\n${bodies.get(p.id) ?? ""}` }));
  const matching = (re: RegExp) => texts.filter((t) => re.test(t.text)).map((t) => t.id);
  const ways = (Object.keys(subject.ways) as Way[]).map((way) => ({ way, same: matching(WAYS[way].re) }));
  const outs = subject.outs.map(([text, re], i) => ({ text, i, same: matching(re) }));
  const combos = ways.flatMap((w) =>
    outs
      .filter((o) => !subject.skip?.[w.way]?.includes(o.i))
      .map((o) => ({ w, o, both: w.same.filter((id) => o.same.includes(id)).length, tie: rand(`${day}|${subject.id}|${w.way}|${o.i}`) })),
  );
  // 둘 다 하는 글이 있으면 차별점이 아니므로 맨 뒤로
  const cost = (c: (typeof combos)[number]) =>
    c.both * 100 + (c.o.same.length + c.w.same.length) / Math.max(1, posts.length) + c.tie * 0.5 + used.filter((u) => u === c.w.way).length;
  combos.sort((a, b) => cost(a) - cost(b));
  const fresh = combos.filter((c) => c.both === 0);
  const usable = fresh.length > 0 ? fresh : combos;
  const { w, o } = usable[round % usable.length];
  const who = subject.who[Math.floor(rand(`${day}|${round}|${subject.id}|who`) * subject.who.length)];
  return { line: lineOf(subject, w.way, o.i), who, way: w.way, out: o.i, sameWay: w.same, sameOut: o.same };
}

export function lineOf(subject: Subject, way: Way, out: number): string {
  return `${josa(subject.ways[way] ?? "", "을", "를")} ${WAYS[way].act} ${subject.outs[out][0]} ${subject.form}`;
}

/** 노트에 담고 프롬프트에 넘길 글. 한 줄 주제에 대상을 덧붙인다 */
export function noteOf(line: string, who?: string): string {
  return who ? `${line} (대상: ${who})` : line;
}

/** 외주 공고에서 되풀이되는 시스템 중 n번째. 문장이 준비된 것만 돌아가며 쓴다 */
export function pickSystem<T extends { name: string }>(systems: T[], day: string, n: number): { system: T; line: string } | null {
  const pool = systems
    .flatMap((system) => (SYSTEM_LINES[system.name] ?? []).map((line, i) => ({ system, line, i })))
    .sort((a, b) => a.i - b.i || rand(`${day}|${b.system.name}`) - rand(`${day}|${a.system.name}`));
  if (pool.length === 0) return null;
  const { system, line } = pool[(n - 1) % pool.length];
  return { system, line };
}

/** 한국 날짜 (YYYY-MM-DD). 날이 바뀌면 뽑히는 차례도 바뀐다 */
export function kstDay(now: Date): string {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}
