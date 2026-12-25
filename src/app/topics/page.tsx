import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { tip } from "@/components/help-tip";
import { LinkPending } from "@/components/nav";
import { SubmitButton } from "@/components/submit-button";
import { Chip, ChipRow, LINK, NOTE, PRIMARY, Page, PageTitle, SECONDARY } from "@/components/ui";
import { formatWon } from "@/lib/bids";
import { TOPICS } from "@/lib/classify";
import { db } from "@/lib/db";
import { repeatedSystems, type Bid } from "@/lib/insights";
import { articleHref } from "@/lib/path";
import { WAYS, type Way } from "@/lib/topic-parts";
import { PER_DRAW, kstDay, noteOf, pickCombo, pickSubjects, pickSystem, type Combo, type SubjectPick, type TopicPost } from "@/lib/topics";
import { keepTopic } from "../ideas/actions";

export const metadata: Metadata = { title: "주제 뽑기 · idea-miner" };

const ROWS = 1000; // 한 번에 읽을 수 있는 최대 줄 수
const MAX_DRAW = 1000;
const MAX_LINKS = 5;

function href(topic: string, n = 1): string {
  const p = new URLSearchParams();
  if (topic) p.set("topic", topic);
  if (n > 1) p.set("n", String(n));
  const s = p.toString();
  return s ? `/topics?${s}` : "/topics";
}

export default async function TopicsPage({ searchParams }: PageProps<"/topics">) {
  await connection();
  const sp = await searchParams;
  const topic = typeof sp.topic === "string" && Object.hasOwn(TOPICS, sp.topic) ? sp.topic : "";
  const n = Math.min(MAX_DRAW, Math.max(1, Math.floor(Number(sp.n)) || 1));
  const day = kstDay(new Date());

  // 외주 공고는 제목만으로 분야를 나누기 어려워, 분야를 고르지 않았을 때만 하나 섞는다
  const [posts, systems] = await Promise.all([loadPosts(), topic ? [] : loadSystems()]);
  const system = pickSystem(systems, day, n);
  const picks = pickSubjects({ day, n, topic, posts, count: system ? PER_DRAW - 1 : PER_DRAW });
  const bodies = await loadBodies([...new Set(picks.flatMap((p) => p.posts.map((x) => x.id)))]);

  const used: Way[] = [];
  const cards = picks.map((pick) => {
    const combo = pickCombo(pick, bodies, day, used);
    used.push(combo.way);
    return { pick, combo, note: noteOf(combo.line, combo.who) };
  });
  const kept = await loadKept([...cards.map((c) => c.note), ...(system ? [system.line] : [])]);
  const here = href(topic, n);

  return (
    <Page>
      <PageTitle title="주제 뽑기" help="topics">
        모인 글이 아직 잘 쓰지 않는 방식을 골라 한 줄 주제로 이어 붙입니다. OKKY 글하고만 견주므로, 마음에 드는 주제는 AI 프롬프트로 시중 서비스부터 확인하세요.
      </PageTitle>
      <div className="mt-4">
        <ChipRow label="분야">
          <Chip href={href("")} on={!topic}>
            전체
          </Chip>
          {Object.keys(TOPICS).map((t) => (
            <Chip key={t} href={href(t)} on={topic === t}>
              {t}
            </Chip>
          ))}
        </ChipRow>
      </div>

      <ol className="mt-4 space-y-3">
        {cards.map(({ pick, combo, note }) => (
          <Card key={pick.subject.id} label={pick.subject.topic} line={combo.line} who={combo.who} note={note} keptId={kept.get(note)}>
            <Evidence pick={pick} combo={combo} here={here} />
          </Card>
        ))}
        {system && (
          <Card label="외주 공고에서" line={system.line} note={system.line} keptId={kept.get(system.line)}>
            <p className={`mt-2 ${NOTE}`}>
              기관 {system.system.orgs}곳이 {system.system.name} 시스템을 따로 맡겼습니다.
              {system.system.budget !== null && ` 예산 중간값은 ${formatWon(system.system.budget)}입니다.`}{" "}
              <Link href={`/bids?status=all&q=${encodeURIComponent(system.system.q)}`} className={`${LINK} whitespace-nowrap`}>
                공고 찾기
              </Link>
            </p>
          </Card>
        )}
      </ol>

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] mt-4 flex gap-2 bg-background/95 py-3 backdrop-blur sm:bottom-0">
        {n > 1 && (
          <Link href={href(topic, n - 1)} className={SECONDARY}>
            <LinkPending>← 이전</LinkPending>
          </Link>
        )}
        <Link href={href(topic, n < MAX_DRAW ? n + 1 : 1)} {...tip("redraw")} className={`flex-1 ${PRIMARY}`}>
          <LinkPending>다시 뽑기</LinkPending>
        </Link>
      </div>
    </Page>
  );
}

function Card({ label, line, who, note, keptId, children }: { label: string; line: string; who?: string; note: string; keptId?: number; children: React.ReactNode }) {
  return (
    <li className="rounded-xl border border-line p-4">
      <p className="text-xs text-muted">{label}</p>
      <h2 className="mt-1 text-[17px] leading-snug font-semibold break-keep">{line}</h2>
      {who && <p className="mt-1 text-sm text-soft">대상: {who}</p>}
      {children}
      <div role="group" aria-label={`${line} 버튼`} className="mt-3 flex gap-2">
        {keptId ? (
          <Link href={`/ideas/${keptId}`} className={SECONDARY}>
            <LinkPending>★ 노트에서 보기</LinkPending>
          </Link>
        ) : (
          <form action={keepTopic}>
            <input type="hidden" name="body" value={note} />
            <SubmitButton pendingText="담는 중…" help="keep" className={SECONDARY}>
              ☆ 노트에 담기
            </SubmitButton>
          </form>
        )}
        <Link href={`/prompt?q=${encodeURIComponent(note)}`} prefetch={false} {...tip("toPrompt")} className={SECONDARY}>
          <LinkPending>AI 프롬프트</LinkPending>
        </Link>
      </div>
    </li>
  );
}

/** 왜 이 조합인지: 비슷한 소재의 글이 몇 개이고 그중 같은 방식을 말한 글이 몇 개인지 */
function Evidence({ pick, combo, here }: { pick: SubjectPick; combo: Combo; here: string }) {
  const { posts, subject } = pick;
  if (posts.length === 0) return <p className={`mt-2 ${NOTE}`}>모인 글 중에는 비슷한 소재를 찾지 못했습니다.</p>;
  const pain = posts.flatMap((p) => p.pains).find((s) => subject.re.test(s));
  const near = (p: TopicPost) => Number(combo.sameOut.includes(p.id)) + Number(combo.sameWay.includes(p.id));
  const links = [...posts].sort((a, b) => near(b) - near(a) || (b.view_count ?? 0) - (a.view_count ?? 0)).slice(0, MAX_LINKS);
  return (
    <>
      <p className={`mt-2 ${NOTE}`}>
        소재가 비슷한 글 {posts.length}개 중 &lsquo;{WAYS[combo.way].label}&rsquo; 방식이 나오는 글은 {combo.sameWay.length}개입니다.
      </p>
      {pain && <p className="mt-2 line-clamp-3 border-l-2 border-line-strong pl-3 text-sm leading-relaxed text-soft">{pain}</p>}
      <details className="mt-1 text-sm">
        <summary className="cursor-pointer py-2 text-muted">비슷한 글 보기</summary>
        <ul className="space-y-1">
          {links.map((p) => (
            <li key={p.id}>
              <Link href={articleHref(p.id, here)} className="block py-1.5 leading-snug break-words text-accent">
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

async function loadPosts(): Promise<TopicPost[]> {
  const out: TopicPost[] = [];
  for (let from = 0; ; from += ROWS) {
    const { data, error } = await db()
      .from("articles")
      .select("id,title,tags,pains,view_count")
      .eq("kind", "project")
      .order("id", { ascending: false })
      .range(from, from + ROWS - 1);
    if (error) throw error;
    out.push(...(data as TopicPost[]));
    if (data.length < ROWS) return out;
  }
}

async function loadBodies(ids: number[]): Promise<Map<number, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await db().from("articles").select("id,body_text").in("id", ids);
  if (error) throw error;
  return new Map((data as { id: number; body_text: string | null }[]).map((r) => [r.id, r.body_text ?? ""]));
}

/** 통찰 화면의 "되풀이해 맡기는 시스템"과 같은 조건 */
async function loadSystems() {
  const { data, error } = await db()
    .from("bids")
    .select("id,title,agency,demand_org,budget,notice_at,close_at,url,topics")
    .eq("work", "build")
    .or("notice_kind.is.null,notice_kind.not.like.*취소*")
    .order("notice_at", { ascending: false, nullsFirst: false })
    .limit(ROWS);
  if (error) throw error;
  return repeatedSystems(data as Bid[]);
}

/** 이미 노트에 담은 주제: 글 → 노트 번호 */
async function loadKept(notes: string[]): Promise<Map<string, number>> {
  const { data, error } = await db().from("ideas").select("id,body").in("body", notes);
  if (error) throw error;
  return new Map((data as { id: number; body: string }[]).map((r) => [r.body, r.id]));
}
