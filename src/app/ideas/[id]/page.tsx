import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { ideaTerms } from "@/lib/ideas";
import { articleHref } from "@/lib/path";
import { deleteIdea, updateIdea } from "../actions";

export const metadata: Metadata = { title: "아이디어 · idea-miner" };

type SimilarRow = { id: number; title: string; created_at: string | null; author_nickname: string | null; view_count: number | null; matched: string[] };

export default async function IdeaPage({ params }: PageProps<"/ideas/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const { data: idea, error } = await db().from("ideas").select("id,body,created_at").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!idea) notFound();
  const body = idea.body as string;

  const terms = ideaTerms(body);
  const similar = terms.length > 0 ? await db().rpc("similar_articles", { terms }) : { data: [], error: null };
  if (similar.error) throw similar.error;
  const rows = (similar.data ?? []) as SimilarRow[];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href="/ideas" className="text-sm text-zinc-500">
        ← 아이디어 노트
      </Link>
      <h1 className="mt-2 text-xl font-bold">
        아이디어 <span className="text-sm font-normal text-zinc-500">{formatDate(idea.created_at)}</span>
      </h1>
      <form action={updateIdea} className="mt-3 flex flex-col gap-2">
        <input type="hidden" name="id" value={id} />
        <textarea
          key={body}
          name="body"
          required
          defaultValue={body}
          maxLength={2000}
          rows={4}
          aria-label="아이디어"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button className="rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
          고치고 다시 찾기
        </button>
      </form>
      <Link href={`/prompt?idea=${id}`} className="mt-2 block rounded-lg border border-zinc-300 py-2.5 text-center text-sm font-semibold dark:border-zinc-700">
        AI에 물어볼 프롬프트 만들기
      </Link>

      <section className="mt-8">
        <h2 className="font-semibold">이미 올라온 비슷한 글</h2>
        <p className="mt-1 text-xs text-zinc-500">
          {terms.length > 0 ? `찾은 낱말: ${terms.join(", ")}. ` : ""}낱말이 겹치는 글만 찾으므로, 다른 말로 쓴 글은 빠질 수 있습니다.
        </p>
        <ul className="mt-2 divide-y divide-zinc-200 dark:divide-zinc-800">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={articleHref(r.id, `/ideas/${id}`)} className="block py-3">
                <p className="font-medium leading-snug">{r.title}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {formatDate(r.created_at)} · {r.author_nickname} · 조회 {r.view_count ?? 0}
                </p>
                <p className="mt-1 text-xs text-blue-600/80 dark:text-blue-400/80">겹친 낱말: {r.matched.join(", ")}</p>
              </Link>
            </li>
          ))}
          {rows.length === 0 && (
            <li className="py-8 text-center text-sm text-zinc-500">
              {terms.length > 0 ? "OKKY 사이드프로젝트 글 중에는 비슷한 글을 찾지 못했습니다." : "무엇에 관한 아이디어인지 낱말을 조금 더 적어 주세요."}
            </li>
          )}
        </ul>
      </section>

      <details className="mt-8 border-t border-zinc-200 pt-3 text-sm text-zinc-500 dark:border-zinc-800">
        <summary className="cursor-pointer py-1">이 아이디어 지우기</summary>
        <form action={deleteIdea} className="mt-1 flex items-center gap-3">
          <input type="hidden" name="id" value={id} />
          <span>되돌릴 수 없습니다.</span>
          <button className="rounded-lg border border-red-300 px-3 py-1.5 text-red-600 dark:border-red-900 dark:text-red-400">지우기</button>
        </form>
      </details>
    </main>
  );
}
