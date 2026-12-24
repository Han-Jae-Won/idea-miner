import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TOPICS } from "@/lib/classify";
import type { PromptSource } from "@/lib/benchmark-prompt";
import { db } from "@/lib/db";
import { ideaSource, postSource, topicSource } from "@/lib/prompt-source";
import { PromptBuilder } from "./prompt-builder";

export const metadata: Metadata = { title: "AI 프롬프트 · idea-miner" };

const QUERY_MAX = 500;
const CHIP = "rounded-full px-3 py-1";
const CHIP_ON = "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900";
const CHIP_OFF = "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300";

type Target = { source: PromptSource; back: { href: string; label: string } };

function rowId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return id;
}

/** 주소에 따라 무엇에 대한 프롬프트인지 정한다: ?idea=노트번호, ?article=글번호, ?topic=분야, ?q=직접 적은 아이디어 */
async function findTarget(sp: Record<string, string | string[] | undefined>, q: string, topic: string): Promise<Target | null> {
  const home = { href: "/", label: "목록" };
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
  if (topic) return { source: await topicSource(topic), back: home };
  if (q) return { source: await ideaSource(q), back: home };
  return null;
}

export default async function PromptPage({ searchParams }: PageProps<"/prompt">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, QUERY_MAX) : "";
  const topic = typeof sp.topic === "string" && Object.hasOwn(TOPICS, sp.topic) ? sp.topic : "";
  const target = await findTarget(sp, q, topic);
  const source = target?.source;
  const back = target?.back ?? { href: "/", label: "목록" };
  const fromRow = sp.idea !== undefined || sp.article !== undefined; // 노트나 글에서 넘어왔으면 대상을 고르는 칸은 접어 둔다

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
          className="rounded-lg border border-zinc-300 px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button className="rounded-lg border border-zinc-300 py-2.5 text-sm font-semibold dark:border-zinc-700">이 아이디어로 만들기</button>
      </form>
      <p className="mt-4 text-sm text-zinc-500">아이디어가 아직 없으면 분야를 고르세요.</p>
      <nav aria-label="분야" className="mt-2 flex flex-wrap gap-2 text-sm">
        {Object.keys(TOPICS).map((t) => (
          <Link key={t} href={`/prompt?topic=${encodeURIComponent(t)}`} aria-current={topic === t || undefined} className={`${CHIP} ${topic === t ? CHIP_ON : CHIP_OFF}`}>
            {t}
          </Link>
        ))}
      </nav>
    </>
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href={back.href} className="text-sm text-zinc-500">
        ← {back.label}
      </Link>
      <h1 className="mt-2 text-xl font-bold">AI 프롬프트</h1>
      <p className="mt-1 text-xs text-zinc-500">
        기존 서비스 벤치마킹, 차별점, 아이디어를 물어보는 글을 만듭니다. 여기 모인 비슷한 글과 불편 문장이 함께 들어갑니다. 복사해서 ChatGPT, Claude, Gemini 같은 AI에 붙여 넣으세요.
      </p>

      {!source && picker}
      {source && (
        <>
          <section className="mt-4 rounded-lg bg-zinc-100 px-3 py-2.5 dark:bg-zinc-900">
            <p className="line-clamp-3 font-medium break-words whitespace-pre-wrap">{source.subject}</p>
            <p className="mt-1 text-xs text-zinc-500">{summary(source)}</p>
          </section>
          <PromptBuilder key={`${source.kind}|${source.subject}`} source={source} />
          <details open={!fromRow} className="mt-8 border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <summary className="cursor-pointer py-1 text-sm font-semibold">다른 아이디어나 분야로 만들기</summary>
            {picker}
          </details>
        </>
      )}
    </main>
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
