import type { Metadata } from "next";
import { connection } from "next/server";
import { SubmitButton } from "@/components/submit-button";
import { FIELD, PRIMARY, Page, PageTitle } from "@/components/ui";
import { db } from "@/lib/db";
import { addIdea } from "./actions";
import { IdeasView, type IdeaListItem } from "./ideas-view";

export const metadata: Metadata = { title: "아이디어 · idea-miner" };

export default async function IdeasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const sp = await searchParams;
  const draft = typeof sp.draft === "string" ? sp.draft.trim().slice(0, 2000) : "";

  const { data, error } = await db().from("ideas").select("id,body,created_at").order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  const rows = (data ?? []) as IdeaListItem[];

  return (
    <Page>
      <PageTitle title="아이디어" guide="ideas" count={`${rows.length}개`}>
        떠오른 아이디어를 적으면 비슷한 글을 찾아 줍니다. 목록과 보드 보기를 전환해 비교해 보세요.
      </PageTitle>
      <form action={addIdea} className="mt-4 flex flex-col gap-2">
        <textarea
          key={draft}
          name="body"
          defaultValue={draft}
          required
          maxLength={2000}
          rows={draft ? 4 : 3}
          aria-label="아이디어"
          placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
          className={FIELD}
        />
        <SubmitButton pendingText="비슷한 글을 찾는 중…" className={PRIMARY}>
          적고 비슷한 글 찾기
        </SubmitButton>
      </form>
      <IdeasView items={rows} />
    </Page>
  );
}
