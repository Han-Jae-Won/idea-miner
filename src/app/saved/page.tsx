import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { articleHref } from "@/lib/path";

export const metadata: Metadata = { title: "저장한 글 · idea-miner" };

type SavedRow = {
  article_id: number;
  memo: string;
  created_at: string;
  articles: { title: string; created_at: string | null; topics: string[] };
};

export default async function SavedPage() {
  await connection();
  const { data, error } = await db()
    .from("saved_articles")
    .select("article_id,memo,created_at,articles!inner(title,created_at,topics)")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  const rows = (data ?? []) as unknown as SavedRow[];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href="/" className="text-sm text-zinc-500">
        ← 목록
      </Link>
      <h1 className="mt-2 text-xl font-bold">
        저장한 글 <span className="text-sm font-normal text-zinc-500">{rows.length}</span>
      </h1>
      <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map((r) => (
          <li key={r.article_id}>
            <Link href={articleHref(r.article_id, "/saved")} className="block py-3">
              {r.memo && <p className="mb-1 whitespace-pre-wrap break-words font-semibold">{r.memo}</p>}
              <p className={r.memo ? "text-sm text-zinc-600 dark:text-zinc-400" : "font-medium leading-snug"}>{r.articles.title}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {formatDate(r.articles.created_at)}
                {r.articles.topics.length > 0 && ` · ${r.articles.topics.join(" · ")}`}
              </p>
            </Link>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="py-10 text-center text-sm text-zinc-500">글을 열고 아래쪽의 &lsquo;저장&rsquo;을 누르면 여기에 모입니다.</li>
        )}
      </ul>
    </main>
  );
}
