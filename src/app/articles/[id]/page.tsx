import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { KIND_LABEL, type Kind } from "@/lib/classify";
import { db, type ArticleRow } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { safePath } from "@/lib/path";
import { saveArticle, unsaveArticle } from "./actions";

/** 본문은 HTML을 그대로 넣지 않고(외부 HTML이라) 텍스트 + 링크만 표시 */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"']+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="break-all text-blue-600 underline dark:text-blue-400">
            {p}
          </a>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

function backLabel(path: string): string {
  if (path === "/saved") return "저장한 글";
  if (path.startsWith("/pains")) return "불편 모음";
  if (path.startsWith("/ideas/")) return "아이디어";
  return "목록";
}

export default async function ArticlePage({ params, searchParams }: PageProps<"/articles/[id]">) {
  const { id } = await params;
  const back = safePath((await searchParams).from);
  const num = Number(id);
  if (!Number.isInteger(num)) notFound();
  const [{ data, error }, saved] = await Promise.all([
    db().from("articles").select("*").eq("id", num).maybeSingle(),
    db().from("saved_articles").select("memo").eq("article_id", num).maybeSingle(),
  ]);
  if (error) throw error;
  if (saved.error) throw saved.error;
  if (!data) notFound();
  const a = data as ArticleRow;
  const memo = saved.data?.memo as string | undefined;
  // 목록은 사이드프로젝트가 기본이라, 다른 종류의 글에서 칩을 누르면 전체에서 찾는다
  const scope = a.kind === "project" ? "" : "kind=all&";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href={back} className="text-sm text-zinc-500">
        ← {backLabel(back)}
      </Link>
      <h1 className="mt-3 text-xl font-bold leading-snug">{a.title}</h1>
      <p className="mt-2 text-xs text-zinc-500">
        {formatDateTime(a.created_at)} · {a.author_nickname} · 조회 {a.view_count ?? 0} · 댓글 {a.note_count ?? 0} · 스크랩{" "}
        {a.scrap_count ?? 0}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        {a.kind && (
          <Link href={`/?kind=${a.kind}`} className="rounded-full bg-zinc-900 px-2 py-0.5 text-white dark:bg-zinc-100 dark:text-zinc-900">
            {KIND_LABEL[a.kind as Kind] ?? a.kind}
          </Link>
        )}
        {a.topics?.map((t) => (
          <Link key={t} href={`/?${scope}topic=${encodeURIComponent(t)}`} className="rounded-full bg-blue-600 px-2 py-0.5 text-white">
            {t}
          </Link>
        ))}
        {a.platforms?.map((p) => (
          <Link key={p} href={`/?${scope}platform=${encodeURIComponent(p)}`} className="rounded-full bg-emerald-600 px-2 py-0.5 text-white">
            {p}
          </Link>
        ))}
      </div>
      {a.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {a.tags.map((t) => (
            <Link key={t} href={`/?${scope}tag=${encodeURIComponent(t)}`} className="rounded-full border border-zinc-300 px-2 py-0.5 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
              #{t}
            </Link>
          ))}
        </div>
      )}
      <article className="mt-6 whitespace-pre-wrap break-words leading-relaxed">
        {a.body_text ? (
          <Linkified text={a.body_text} />
        ) : (
          <span className="text-sm text-zinc-500">
            {a.detail_error ? `본문 수집 실패: ${a.detail_error}` : "본문을 아직 수집하지 않았습니다."}
          </span>
        )}
      </article>
      <a
        href={`https://okky.kr/articles/${a.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-block rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
      >
        OKKY 원문 보기 ↗
      </a>
      {a.kind === "project" && (
        <Link href={`/prompt?article=${a.id}`} className="mt-2 ml-2 inline-block rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">
          AI 프롬프트 만들기
        </Link>
      )}
      <section className="mt-8 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <h2 className="font-semibold">{memo === undefined ? "이 글 저장" : "★ 저장한 글"}</h2>
        <form action={saveArticle} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="id" value={a.id} />
          <textarea
            key={memo ?? ""}
            name="memo"
            defaultValue={memo ?? ""}
            maxLength={1000}
            rows={2}
            aria-label="메모"
            placeholder="떠오른 아이디어 (비워 두어도 됩니다)"
            className="rounded-lg border border-zinc-300 px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button className="rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
            {memo === undefined ? "저장" : "메모 고치기"}
          </button>
        </form>
        {memo !== undefined && (
          <details className="mt-3 text-sm text-zinc-500">
            <summary className="cursor-pointer py-1">저장 취소</summary>
            <form action={unsaveArticle} className="mt-1 flex items-center gap-3">
              <input type="hidden" name="id" value={a.id} />
              <span>메모도 함께 지워집니다.</span>
              <button className="rounded-lg border border-red-300 px-3 py-1.5 text-red-600 dark:border-red-900 dark:text-red-400">지우기</button>
            </form>
          </details>
        )}
      </section>
    </main>
  );
}
