import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { KIND_LABEL, type Kind } from "@/lib/classify";
import { db, type ArticleRow } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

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

export default async function ArticlePage({ params }: PageProps<"/articles/[id]">) {
  const { id } = await params;
  const num = Number(id);
  if (!Number.isInteger(num)) notFound();
  const { data, error } = await db().from("articles").select("*").eq("id", num).maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  const a = data as ArticleRow;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href="/" className="text-sm text-zinc-500">
        ← 목록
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
          <Link key={t} href={`/?topic=${encodeURIComponent(t)}`} className="rounded-full bg-blue-600 px-2 py-0.5 text-white">
            {t}
          </Link>
        ))}
        {a.platforms?.map((p) => (
          <Link key={p} href={`/?platform=${encodeURIComponent(p)}`} className="rounded-full bg-emerald-600 px-2 py-0.5 text-white">
            {p}
          </Link>
        ))}
      </div>
      {a.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {a.tags.map((t) => (
            <Link key={t} href={`/?tag=${encodeURIComponent(t)}`} className="rounded-full border border-zinc-300 px-2 py-0.5 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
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
    </main>
  );
}
