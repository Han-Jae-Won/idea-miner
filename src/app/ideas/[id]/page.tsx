import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { tip } from "@/components/help-tip";
import { SubmitButton } from "@/components/submit-button";
import { BackLink, DANGER, Empty, FIELD, LIST, NOTE, PRIMARY, Page, PageTitle, ROW, SECONDARY } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { ideaTerms } from "@/lib/ideas";
import { articleHref } from "@/lib/path";
import { deleteIdea, updateIdea } from "../actions";
import { IdeaWorkbench } from "./idea-workbench";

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
    <Page>
      <BackLink href="/ideas">아이디어</BackLink>
      <PageTitle title="아이디어" guide="idea" count={`${formatDate(idea.created_at)} 작성`} />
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
          className={FIELD}
        />
        <SubmitButton pendingText="비슷한 글을 찾는 중…" className={PRIMARY}>
          고치고 다시 찾기
        </SubmitButton>
      </form>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Link href={`/prompt?idea=${id}`} {...tip("research")} className={SECONDARY}>
          비슷한 서비스 찾기
        </Link>
        <Link href={`/prompt?idea=${id}&mode=design`} {...tip("design")} className={SECONDARY}>
          만들 계획 짜기
        </Link>
      </div>

      <IdeaWorkbench id={id} body={body} />

      <section className="mt-8">
        <h2 className="font-semibold">이미 올라온 비슷한 글</h2>
        <p className={`mt-1 ${NOTE}`}>
          {terms.length > 0 ? `찾은 낱말: ${terms.join(", ")}. ` : ""}낱말이 겹치는 글만 찾으므로, 다른 말로 쓴 글은 빠질 수 있습니다.
        </p>
        <ul className={`mt-2 ${LIST}`}>
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={articleHref(r.id, `/ideas/${id}`)} className={ROW}>
                <p className="font-medium leading-snug">{r.title}</p>
                <p className="mt-1 text-xs text-muted">
                  {formatDate(r.created_at)} · {r.author_nickname} · 조회 {r.view_count ?? 0}
                </p>
                <p className="mt-1 text-xs text-accent">겹친 낱말: {r.matched.join(", ")}</p>
              </Link>
            </li>
          ))}
        </ul>
        {rows.length === 0 && (
          <Empty>{terms.length > 0 ? "OKKY 사이드프로젝트 글 중에는 비슷한 글을 찾지 못했습니다." : "무엇에 관한 아이디어인지 낱말을 조금 더 적어 주세요."}</Empty>
        )}
      </section>

      <details className="mt-8 border-t border-line pt-3 text-sm text-muted">
        <summary className="cursor-pointer py-1">이 아이디어 지우기</summary>
        <form action={deleteIdea} className="mt-1 flex items-center gap-3">
          <input type="hidden" name="id" value={id} />
          <span>되돌릴 수 없습니다.</span>
          <SubmitButton pendingText="지우는 중…" className={DANGER}>
            지우기
          </SubmitButton>
        </form>
      </details>
    </Page>
  );
}
