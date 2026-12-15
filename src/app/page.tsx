import Link from "next/link";
import { db, type ArticleRow } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";

const PAGE_SIZE = 30;

type Search = { q?: string; tag?: string; page?: string };

function href(base: Search, patch: Search) {
  const p = new URLSearchParams();
  const merged = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const tag = sp.tag?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  let query = db()
    .from("articles")
    .select("id,title,author_nickname,tags,view_count,note_count,created_at", { count: "exact" })
    .order("created_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (q) {
    const safe = q.replace(/[%_,()]/g, " ");
    query = query.or(`title.ilike.%${safe}%,body_text.ilike.%${safe}%`);
  }
  if (tag) query = query.contains("tags", [tag]);

  const [list, total, pending, tags, last] = await Promise.all([
    query,
    db().from("articles").select("id", { count: "exact", head: true }),
    db().from("articles").select("id", { count: "exact", head: true }).is("detail_fetched_at", null),
    db().rpc("top_tags", { max_count: 20 }),
    db().from("crawl_state").select("value").eq("key", "last_incremental").maybeSingle(),
  ]);
  if (list.error) throw list.error;

  const rows = (list.data ?? []) as Pick<
    ArticleRow,
    "id" | "title" | "author_nickname" | "tags" | "view_count" | "note_count" | "created_at"
  >[];
  const count = list.count ?? 0;
  const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const lastRun = (last.data?.value as { at?: string; newCount?: number } | undefined) ?? undefined;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16">
      <header className="sticky top-0 z-10 -mx-4 border-b border-zinc-200 bg-background/95 px-4 pt-4 pb-3 backdrop-blur dark:border-zinc-800">
        <div className="flex items-baseline justify-between gap-2">
          <Link href="/" className="text-lg font-bold">
            idea-miner
          </Link>
          <span className="text-xs text-zinc-500">
            전체 {total.count?.toLocaleString() ?? 0}건
            {pending.count ? ` · 본문 대기 ${pending.count.toLocaleString()}` : ""}
          </span>
        </div>
        <form action="/" className="mt-3 flex gap-2">
          {tag && <input type="hidden" name="tag" value={tag} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="제목·본문 검색"
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button className="rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
            검색
          </button>
        </form>
        <div className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          {tag && (
            <Link href={href({ q }, {})} className="shrink-0 rounded-full bg-zinc-900 px-3 py-1 text-white dark:bg-zinc-100 dark:text-zinc-900">
              #{tag} ✕
            </Link>
          )}
          {((tags.data ?? []) as { tag: string; cnt: number }[])
            .filter((t) => t.tag !== tag)
            .map((t) => (
              <Link
                key={t.tag}
                href={href({ q }, { tag: t.tag })}
                className="shrink-0 rounded-full border border-zinc-300 px-3 py-1 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
              >
                #{t.tag} <span className="text-zinc-400">{t.cnt}</span>
              </Link>
            ))}
        </div>
      </header>

      {(q || tag) && (
        <p className="mt-3 text-sm text-zinc-500">검색 결과 {count.toLocaleString()}건</p>
      )}

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map((a) => (
          <li key={a.id} className="py-3">
            <Link href={`/articles/${a.id}`} className="block">
              <p className="font-medium leading-snug">{a.title}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {formatDate(a.created_at)} · {a.author_nickname} · 조회 {a.view_count ?? 0} · 댓글 {a.note_count ?? 0}
              </p>
              {a.tags.length > 0 && (
                <p className="mt-1 truncate text-xs text-zinc-400">{a.tags.map((t) => `#${t}`).join(" ")}</p>
              )}
            </Link>
          </li>
        ))}
        {rows.length === 0 && <li className="py-10 text-center text-sm text-zinc-500">글이 없습니다.</li>}
      </ul>

      <nav className="mt-6 flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link href={href(sp, { page: String(page - 1) })} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
            ← 이전
          </Link>
        ) : (
          <span />
        )}
        <span className="text-zinc-500">
          {page} / {lastPage}
        </span>
        {page < lastPage ? (
          <Link href={href(sp, { page: String(page + 1) })} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
            다음 →
          </Link>
        ) : (
          <span />
        )}
      </nav>

      {lastRun?.at && (
        <p className="mt-8 text-center text-xs text-zinc-400">
          마지막 자동 수집 {formatDateTime(lastRun.at)} (새 글 {lastRun.newCount ?? 0}건)
        </p>
      )}
    </main>
  );
}
