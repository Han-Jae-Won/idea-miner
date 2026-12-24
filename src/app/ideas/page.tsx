import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { addIdea } from "./actions";

export const metadata: Metadata = { title: "아이디어 노트 · idea-miner" };

type IdeaRow = { id: number; body: string; created_at: string };

export default async function IdeasPage() {
  await connection();
  const { data, error } = await db().from("ideas").select("id,body,created_at").order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  const rows = (data ?? []) as IdeaRow[];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href="/" className="text-sm text-zinc-500">
        ← 목록
      </Link>
      <h1 className="mt-2 text-xl font-bold">
        아이디어 노트 <span className="text-sm font-normal text-zinc-500">{rows.length}</span>
      </h1>
      <form action={addIdea} className="mt-3 flex flex-col gap-2">
        <textarea
          name="body"
          required
          maxLength={2000}
          rows={3}
          aria-label="아이디어"
          placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button className="rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
          적고 비슷한 글 찾기
        </button>
      </form>
      <ul className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/ideas/${r.id}`} className="block py-3">
              <p className="line-clamp-3 whitespace-pre-wrap break-words font-medium leading-snug">{r.body}</p>
              <p className="mt-1 text-xs text-zinc-500">{formatDate(r.created_at)}</p>
            </Link>
          </li>
        ))}
        {rows.length === 0 && <li className="py-10 text-center text-sm text-zinc-500">아직 적은 아이디어가 없습니다.</li>}
      </ul>
    </main>
  );
}
