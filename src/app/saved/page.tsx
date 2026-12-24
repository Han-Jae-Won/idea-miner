import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Empty, LIST, Page, PageTitle, ROW } from "@/components/ui";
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
    <Page>
      <PageTitle title="저장한 글" count={`${rows.length}개`} />
      <ul className={`mt-3 ${LIST}`}>
        {rows.map((r) => (
          <li key={r.article_id}>
            <Link href={articleHref(r.article_id, "/saved")} className={ROW}>
              {r.memo && <p className="mb-1 whitespace-pre-wrap break-words font-semibold">{r.memo}</p>}
              <p className={r.memo ? "text-sm text-soft" : "font-medium leading-snug"}>{r.articles.title}</p>
              <p className="mt-1 text-xs text-muted">
                {formatDate(r.articles.created_at)}
                {r.articles.topics.length > 0 && ` · ${r.articles.topics.join(" · ")}`}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {rows.length === 0 && <Empty action={{ href: "/", label: "글 보러 가기" }}>글을 열고 &lsquo;☆ 저장&rsquo;을 누르면 여기에 모입니다.</Empty>}
    </Page>
  );
}
