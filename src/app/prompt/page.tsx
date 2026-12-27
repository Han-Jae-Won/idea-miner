import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyTextButton } from "@/components/copy-text-button";
import { BackLink, LINK, Page, PageTitle, SECONDARY } from "@/components/ui";
import { TOPICS } from "@/lib/classify";
import type { PromptSource } from "@/lib/benchmark-prompt";
import { db } from "@/lib/db";
import { PROMPT_PRESETS } from "@/lib/prompt-presets";
import { bidSource, contestSource, ideaSource, newsSource, postSource, topicSource } from "@/lib/prompt-source";
import { PhraseBook } from "./phrase-book";
import { PromptBuilder } from "./prompt-builder";
import { ModeTabs } from "./prompt-mode";
import { PromptStart } from "./prompt-start";
import { SavedPrompts } from "./saved-prompts";
import { TargetPicker } from "./target-picker";

export const metadata: Metadata = { title: "AI에게 시킬 말 · idea-miner" };

const QUERY_MAX = 500;

type Target = { source: PromptSource; back?: { href: string; label: string } };

function rowId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return id;
}

/** 주소에 따라 무엇에 대한 프롬프트인지 정한다: ?idea=노트번호, ?article=글번호, ?bid=공고번호, ?contest=공모전번호, ?news=뉴스번호, ?topic=분야, ?q=직접 적은 아이디어. ?mode=design 은 설계, ?mode=apply 는 신청 글 프롬프트로 연다 */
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
    return { source, back: { href: "/contests", label: "공모" } };
  }
  if (typeof sp.news === "string") {
    const source = await newsSource(sp.news);
    if (!source) notFound();
    return { source, back: { href: "/news", label: "뉴스 실마리" } };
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

  const picker = <TargetPicker q={q} topic={topic} topics={Object.keys(TOPICS)} maxLength={QUERY_MAX} />;

  return (
    <Page>
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      <PageTitle title="AI에게 시킬 말" guide="prompt">
        만든 글을 복사해서 ChatGPT, Claude, Gemini 같은 AI에 붙여 넣으세요.
      </PageTitle>
      <a href="#phrases" className={`inline-flex min-h-11 items-center text-sm ${LINK}`}>
        자주 쓰는 문장 복사하기 ↓
      </a>
      <ModeTabs />

      {!source && (
        <>
          <PromptStart />
          <h2 className="mt-6 text-lg font-bold">내 아이디어로 만들기</h2>
          {picker}
        </>
      )}
      {source && (
        <>
          <section className="mt-4 rounded-lg bg-surface px-3 py-2.5">
            <p className="line-clamp-3 font-medium break-words whitespace-pre-wrap">{source.subject}</p>
            <p className="mt-1 text-xs text-muted">{summary(source)}</p>
          </section>
          <PromptBuilder key={`${source.kind}|${source.subject}`} source={source} />
          <details open={!fromRow} className="mt-8 border-t border-line pt-3">
            <summary className="cursor-pointer py-1 text-sm font-semibold">다른 주제나 분야로 만들기</summary>
            {picker}
          </details>
        </>
      )}

      <PhraseBook />
      <SavedPrompts />

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="text-lg font-bold">바로 복사하는 프롬프트 모음</h2>
        <p className="mt-1 text-sm text-muted">버튼을 한 번 눌러 가져다 쓰고, 아래에 내 아이디어나 자료를 붙여 넣으세요.</p>
        <ul className="mt-3 space-y-3">
          {PROMPT_PRESETS.map((p) => (
            <li key={p.id} className="rounded-xl border border-line p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold text-accent">{p.category}</span>
                  <h3 className="mt-0.5 font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm text-muted">{p.summary}</p>
                </div>
              </div>
              <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-xs leading-relaxed text-soft">{p.body}</p>
              <div className="mt-3">
                <CopyTextButton
                  text={p.body}
                  label="복사하기"
                  copiedLabel="복사됨"
                  notice="복사했습니다. AI 대화창에 붙여 넣으세요."
                  className={`${SECONDARY} min-h-10 px-3 text-[13px]`}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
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
