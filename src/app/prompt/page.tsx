import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink, Chip, ChipRow, FIELD, Page, PageTitle, SECONDARY } from "@/components/ui";
import { TOPICS } from "@/lib/classify";
import type { PromptSource } from "@/lib/benchmark-prompt";
import { db } from "@/lib/db";
import { bidSource, contestSource, ideaSource, newsSource, postSource, topicSource } from "@/lib/prompt-source";
import { PromptBuilder } from "./prompt-builder";

export const metadata: Metadata = { title: "AI 프롬프트 · idea-miner" };

const QUERY_MAX = 500;

type Target = { source: PromptSource; back?: { href: string; label: string } };

function rowId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return id;
}

/** 주소에 따라 무엇에 대한 프롬프트인지 정한다: ?idea=노트번호, ?article=글번호, ?bid=공고번호, ?contest=공모전번호, ?news=뉴스번호, ?topic=분야, ?q=직접 적은 아이디어 */
async function findTarget(sp: Record<string, string | string[] | undefined>, q: string, topic: string): Promise<Target | null> {
  if (typeof sp.idea === "string") {
    const id = rowId(sp.idea);
    const { data, error } = await db().from("ideas").select("body").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) notFound();
    return { source: await ideaSource(data.body as string), back: { href: `/ideas/${id}`, label: "아이디어" } };
  }
  if (typeof sp.article === "string") {
    const id = rowId(sp.article);
    const source = await postSource(id);
    if (!source) notFound();
    return { source, back: { href: `/articles/${id}`, label: "글" } };
  }
  if (typeof sp.bid === "string") {
    const source = await bidSource(sp.bid);
    if (!source) notFound();
    return { source, back: { href: "/bids", label: "외주 공고" } };
  }
  if (typeof sp.contest === "string") {
    const source = await contestSource(rowId(sp.contest));
    if (!source) notFound();
    return { source, back: { href: "/contests", label: "공모전" } };
  }
  if (typeof sp.news === "string") {
    const source = await newsSource(sp.news);
    if (!source) notFound();
    return { source, back: { href: "/news", label: "뉴스" } };
  }
  if (topic) return { source: await topicSource(topic) };
  if (q) return { source: await ideaSource(q) };
  return null;
}

export default async function PromptPage({ searchParams }: PageProps<"/prompt">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, QUERY_MAX) : "";
  const topic = typeof sp.topic === "string" && Object.hasOwn(TOPICS, sp.topic) ? sp.topic : "";
  const target = await findTarget(sp, q, topic);
  const source = target?.source;
  const back = target?.back;
  const fromRow = [sp.idea, sp.article, sp.bid, sp.contest, sp.news].some((v) => v !== undefined); // 노트나 글, 공고에서 넘어왔으면 대상을 고르는 칸은 접어 둔다

  const picker = (
    <>
      <form action="/prompt" className="mt-3 flex flex-col gap-2">
        <textarea
          key={q}
          name="q"
          required
          defaultValue={q}
          maxLength={QUERY_MAX}
          rows={2}
          aria-label="아이디어"
          placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
          className={FIELD}
        />
        <button className={SECONDARY}>이 아이디어로 만들기</button>
      </form>
      <p className="mt-4 text-sm text-muted">아이디어가 아직 없으면 분야를 고르세요.</p>
      <div className="mt-2">
        <ChipRow label="분야" wrap>
          {Object.keys(TOPICS).map((t) => (
            <Chip key={t} href={`/prompt?topic=${encodeURIComponent(t)}`} on={topic === t}>
              {t}
            </Chip>
          ))}
        </ChipRow>
      </div>
    </>
  );

  return (
    <Page>
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      <PageTitle title="AI 프롬프트">
        기존 서비스 벤치마킹, 차별점, 아이디어를 물어보는 글을 만듭니다. 여기 모인 비슷한 글과 불편 문장이 함께 들어갑니다. 복사해서 ChatGPT, Claude, Gemini 같은 AI에 붙여 넣으세요.
      </PageTitle>

      {!source && picker}
      {source && (
        <>
          <section className="mt-4 rounded-lg bg-surface px-3 py-2.5">
            <p className="line-clamp-3 font-medium break-words whitespace-pre-wrap">{source.subject}</p>
            <p className="mt-1 text-xs text-muted">{summary(source)}</p>
          </section>
          <PromptBuilder key={`${source.kind}|${source.subject}`} source={source} />
          <details open={!fromRow} className="mt-8 border-t border-line pt-3">
            <summary className="cursor-pointer py-1 text-sm font-semibold">다른 아이디어나 분야로 만들기</summary>
            {picker}
          </details>
        </>
      )}
    </Page>
  );
}

function summary(s: PromptSource): string {
  const parts = [
    s.posts.length > 0 && `${s.kind === "topic" ? "많이 본" : "비슷한"} 글 ${s.posts.length}개`,
    s.pains.length > 0 && `불편 문장 ${s.pains.length}개`,
    s.bids.length > 0 && `외주 공고 ${s.bids.length}건`,
  ].filter(Boolean);
  return parts.length > 0 ? `함께 넣은 자료: ${parts.join(", ")}` : "겹치는 글을 찾지 못해 자료 없이 요청만 넣었습니다.";
}
