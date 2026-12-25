import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { tip } from "@/components/help-tip";
import { SubmitButton } from "@/components/submit-button";
import { BackLink, DANGER, FIELD, PRIMARY, Page, SECONDARY } from "@/components/ui";
import { KIND_LABEL, type Kind } from "@/lib/classify";
import { db, type ArticleRow } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { safePath } from "@/lib/path";
import { saveArticle, unsaveArticle } from "./actions";

const TAG = "inline-flex min-h-8 items-center rounded-full px-3";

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
  if (path.startsWith("/insights")) return "노려볼 분야";
  if (path.startsWith("/ideas/")) return "아이디어";
  return "목록";
}

export default async function ArticlePage({ params, searchParams }: PageProps<"/articles/[id]">) {
  const { id } = await params;
  const back = safePath((await searchParams).from ?? "/articles");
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
    <Page>
      <BackLink href={back}>{backLabel(back)}</BackLink>
      <h1 className="text-[22px] leading-snug font-bold break-words">{a.title}</h1>
      <p className="mt-2 text-[13px] text-muted">
        {formatDateTime(a.created_at)} · {a.author_nickname} · 조회 {(a.view_count ?? 0).toLocaleString()} · 댓글 {a.note_count ?? 0} · 스크랩 {a.scrap_count ?? 0}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {memo === undefined ? (
          <form action={saveArticle}>
            <input type="hidden" name="id" value={a.id} />
            <SubmitButton pendingText="저장 중…" help="saveArticle" className={PRIMARY}>
              ☆ 저장
            </SubmitButton>
          </form>
        ) : (
          <a href="#memo" className={`${SECONDARY} text-amber-700 dark:text-amber-400`}>
            ★ 저장됨
          </a>
        )}
        <a href={`https://okky.kr/articles/${a.id}`} target="_blank" rel="noopener noreferrer" className={SECONDARY}>
          원문 ↗
        </a>
        {a.kind === "project" && (
          <Link href={`/prompt?article=${a.id}`} {...tip("toPrompt")} className={SECONDARY}>
            AI에게 시킬 말
          </Link>
        )}
      </div>

      <article className="mt-6 whitespace-pre-wrap break-words leading-relaxed">
        {a.body_text ? (
          <Linkified text={a.body_text} />
        ) : (
          <span className="text-sm text-muted">
            {a.detail_error ? `본문 수집 실패: ${a.detail_error}` : "본문을 아직 수집하지 않았습니다."}
          </span>
        )}
      </article>

      <section aria-label="분류" className="mt-8 flex flex-wrap gap-2 border-t border-line pt-5 text-[13px]">
        {a.kind && (
          <Link href={`/articles?kind=${a.kind}`} className={`${TAG} bg-foreground text-background`}>
            {KIND_LABEL[a.kind as Kind] ?? a.kind}
          </Link>
        )}
        {a.topics?.map((t) => (
          <Link key={t} href={`/articles?${scope}topic=${encodeURIComponent(t)}`} className={`${TAG} bg-accent-soft text-accent`}>
            {t}
          </Link>
        ))}
        {a.platforms?.map((p) => (
          <Link key={p} href={`/articles?${scope}platform=${encodeURIComponent(p)}`} className={`${TAG} bg-surface text-soft`}>
            {p}
          </Link>
        ))}
        {a.tags.map((t) => (
          <Link key={t} href={`/articles?${scope}tag=${encodeURIComponent(t)}`} className={`${TAG} border border-line-strong text-muted`}>
            #{t}
          </Link>
        ))}
      </section>

      <section id="memo" className="mt-8 border-t border-line pt-5">
        <h2 className="font-semibold">{memo === undefined ? "메모와 함께 저장" : "내 메모"}</h2>
        <form action={saveArticle} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="id" value={a.id} />
          <textarea
            key={memo ?? ""}
            name="memo"
            defaultValue={memo ?? ""}
            maxLength={1000}
            rows={3}
            aria-label="메모"
            placeholder="떠오른 아이디어 (비워 두어도 됩니다)"
            className={FIELD}
          />
          <SubmitButton pendingText="저장 중…" className={SECONDARY}>
            {memo === undefined ? "메모와 함께 저장" : "메모 고치기"}
          </SubmitButton>
        </form>
        {memo !== undefined && (
          <details className="mt-3 text-sm text-muted">
            <summary className="cursor-pointer py-2">저장 취소</summary>
            <form action={unsaveArticle} className="mt-1 flex items-center gap-3">
              <input type="hidden" name="id" value={a.id} />
              <span>메모도 함께 지워집니다.</span>
              <SubmitButton pendingText="지우는 중…" className={DANGER}>
                저장 취소
              </SubmitButton>
            </form>
          </details>
        )}
      </section>
    </Page>
  );
}
