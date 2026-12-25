import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { SubmitButton } from "@/components/submit-button";
import { Empty, FIELD, LIST, PRIMARY, Page, PageTitle, ROW } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { addIdea } from "./actions";

export const metadata: Metadata = { title: "아이디어 · idea-miner" };

type IdeaRow = { id: number; body: string; created_at: string };

export default async function IdeasPage() {
  await connection();
  const { data, error } = await db().from("ideas").select("id,body,created_at").order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  const rows = (data ?? []) as IdeaRow[];

  return (
    <Page>
      <PageTitle title="아이디어" guide="ideas" count={`${rows.length}개`}>
        떠오른 아이디어를 적으면 이미 올라온 비슷한 글을 찾아 줍니다.
      </PageTitle>
      <form action={addIdea} className="mt-4 flex flex-col gap-2">
        <textarea
          name="body"
          required
          maxLength={2000}
          rows={3}
          aria-label="아이디어"
          placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
          className={FIELD}
        />
        <SubmitButton pendingText="비슷한 글을 찾는 중…" className={PRIMARY}>
          적고 비슷한 글 찾기
        </SubmitButton>
      </form>
      <ul className={`mt-4 ${LIST}`}>
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/ideas/${r.id}`} className={ROW}>
              <p className="line-clamp-3 whitespace-pre-wrap break-words font-medium leading-snug">{r.body}</p>
              <p className="mt-1 text-xs text-muted">{formatDate(r.created_at)}</p>
            </Link>
          </li>
        ))}
      </ul>
      {rows.length === 0 && <Empty>아직 적은 아이디어가 없습니다.</Empty>}
    </Page>
  );
}
