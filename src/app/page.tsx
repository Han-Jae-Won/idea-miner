import Link from "next/link";
import { KIND_LABEL, type Kind } from "@/lib/classify";
import { DETAIL_KINDS } from "@/lib/collect";
import { db, type ArticleRow } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { articleHref } from "@/lib/path";

const PAGE_SIZE = 30;
const DEFAULT_KIND = "project"; // 광고가 섞이지 않게 사이드프로젝트를 먼저 보여 준다
const NAV = "shrink-0 text-sm font-semibold whitespace-nowrap text-blue-600 dark:text-blue-400";

type Search = { q?: string; tag?: string; kind?: string; topic?: string; platform?: string; page?: string };

function href(base: Search, patch: Search) {
  const p = new URLSearchParams();
  const merged = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v && !(k === "kind" && v === DEFAULT_KIND)) p.set(k, v);
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const tag = sp.tag?.trim() ?? "";
  const kind = sp.kind?.trim() || DEFAULT_KIND; // "all" = 전체
  const topic = sp.topic?.trim() ?? "";
  const platform = sp.platform?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  let query = db()
    .from("articles")
    .select("id,title,author_nickname,tags,view_count,note_count,created_at,kind,topics,saved_articles(article_id)", { count: "exact" })
    .order("created_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (q) {
    const safe = q.replace(/[%_,()]/g, " ");
    query = query.or(`title.ilike.%${safe}%,body_text.ilike.%${safe}%`);
  }
  if (tag) query = query.contains("tags", [tag]);
  if (kind !== "all") query = query.eq("kind", kind);
  if (topic) query = query.contains("topics", [topic]);
  if (platform) query = query.contains("platforms", [platform]);

  const [list, total, pending, tags, last, kinds] = await Promise.all([
    query,
    db().from("articles").select("id", { count: "exact", head: true }),
    db().from("articles").select("id", { count: "exact", head: true }).in("kind", DETAIL_KINDS).is("detail_fetched_at", null).is("detail_error", null),
    db().rpc("top_tags_by_kind", { only_kind: kind === "all" ? null : kind, max_count: 20 }),
    db().from("crawl_state").select("value").eq("key", "last_incremental").maybeSingle(),
    db().rpc("kind_counts"),
  ]);
  const kindCounts = new Map(((kinds.data ?? []) as { kind: string; cnt: number }[]).map((k) => [k.kind, Number(k.cnt)]));
  if (list.error) throw list.error;
  if (tags.error) throw tags.error;

  const rows = (list.data ?? []) as unknown as (Pick<
    ArticleRow,
    "id" | "title" | "author_nickname" | "tags" | "view_count" | "note_count" | "created_at" | "kind" | "topics"
  > & { saved_articles: { article_id: number } | null })[];
  const base: Search = { q, tag, kind, topic, platform };
  const here = href(base, { page: page > 1 ? String(page) : undefined });
  const count = list.count ?? 0;
  const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const lastRun = (last.data?.value as { at?: string; newCount?: number } | undefined) ?? undefined;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16">
      <header className="z-10 -mx-4 sm:sticky sm:top-0 border-b border-zinc-200 bg-background/95 px-4 pt-4 pb-3 backdrop-blur dark:border-zinc-800">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <Link href="/" className="shrink-0 text-lg font-bold">
            idea-miner
          </Link>
          <span className="flex flex-wrap items-baseline gap-x-3">
            <Link href="/insights" className={NAV}>
              통찰
            </Link>
            <Link href="/pains" className={NAV}>
              불편
            </Link>
            <Link href="/ideas" className={NAV}>
              노트
            </Link>
            <Link href="/saved" className={NAV}>
              저장
            </Link>
            <Link href="/contests" className={NAV}>
              공모전
            </Link>
            <Link href="/bids" className={NAV}>
              외주
            </Link>
            <Link href="/trends" className={NAV}>
              트렌드
            </Link>
            <Link href="/prompt" className={NAV}>
              프롬프트
            </Link>
          </span>
        </div>
        <form action="/" className="mt-3 flex gap-2">
          {tag && <input type="hidden" name="tag" value={tag} />}
          {kind !== DEFAULT_KIND && <input type="hidden" name="kind" value={kind} />}
          {topic && <input type="hidden" name="topic" value={topic} />}
          {platform && <input type="hidden" name="platform" value={platform} />}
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
          {([DEFAULT_KIND, "all", ...Object.keys(KIND_LABEL).filter((k) => k !== DEFAULT_KIND)] as (Kind | "all")[]).map((k) => (
            <Link
              key={k}
              href={href(base, { kind: k, tag: undefined })}
              className={`shrink-0 rounded-full px-3 py-1 ${kind === k ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"}`}
            >
              {k === "all" ? "전체" : KIND_LABEL[k]}{" "}
              <span className="opacity-60">{((k === "all" ? total.count : kindCounts.get(k)) ?? 0).toLocaleString()}</span>
            </Link>
          ))}
        </div>
        {(topic || platform) && (
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            {topic && (
              <Link href={href({ ...base, topic: undefined }, {})} className="rounded-full bg-blue-600 px-3 py-1 text-white">
                분야: {topic} ✕
              </Link>
            )}
            {platform && (
              <Link href={href({ ...base, platform: undefined }, {})} className="rounded-full bg-blue-600 px-3 py-1 text-white">
                플랫폼: {platform} ✕
              </Link>
            )}
          </div>
        )}
        <div className="mt-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
          {tag && (
            <Link href={href({ ...base, tag: undefined }, {})} className="shrink-0 rounded-full bg-zinc-900 px-3 py-1 text-white dark:bg-zinc-100 dark:text-zinc-900">
              #{tag} ✕
            </Link>
          )}
          {((tags.data ?? []) as { tag: string; cnt: number }[])
            .filter((t) => t.tag !== tag)
            .map((t) => (
              <Link
                key={t.tag}
                href={href(base, { tag: t.tag })}
                className="shrink-0 rounded-full border border-zinc-300 px-3 py-1 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
              >
                #{t.tag} <span className="text-zinc-400">{t.cnt}</span>
              </Link>
            ))}
        </div>
      </header>

      {(q || tag || topic || platform) && (
        <p className="mt-3 flex justify-between text-sm text-zinc-500">
          <span>
            {kind === "all" ? "전체" : (KIND_LABEL[kind as Kind] ?? kind)}에서 {count.toLocaleString()}건
          </span>
          {kind !== "all" && (
            <Link href={href(base, { kind: "all" })} className="font-semibold text-blue-600 dark:text-blue-400">
              전체에서 찾기
            </Link>
          )}
        </p>
      )}

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map((a) => (
          <li key={a.id} className="py-3">
            <Link href={articleHref(a.id, here)} className="block">
              <p className="font-medium leading-snug">
                {a.saved_articles && (
                  <span className="mr-1 text-amber-500" aria-label="저장한 글">
                    ★
                  </span>
                )}
                {kind === "all" && a.kind && a.kind !== "project" && (
                  <span className="mr-1.5 rounded bg-zinc-100 px-1.5 py-0.5 align-middle text-[11px] font-normal text-zinc-500 dark:bg-zinc-800">
                    {KIND_LABEL[a.kind as Kind] ?? a.kind}
                  </span>
                )}
                {a.title}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {formatDate(a.created_at)} · {a.author_nickname} · 조회 {a.view_count ?? 0} · 댓글 {a.note_count ?? 0}
              </p>
              {(a.topics?.length > 0 || a.tags.length > 0) && (
                <p className="mt-1 truncate text-xs text-zinc-400">
                  {a.topics?.length > 0 && <span className="text-blue-600/80 dark:text-blue-400/80">{a.topics.join(" · ")} </span>}
                  {a.tags.map((t) => `#${t}`).join(" ")}
                </p>
              )}
            </Link>
          </li>
        ))}
        {rows.length === 0 && <li className="py-10 text-center text-sm text-zinc-500">글이 없습니다.</li>}
      </ul>

      <nav className="mt-6 flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link href={href(base, { page: String(page - 1) })} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
            ← 이전
          </Link>
        ) : (
          <span />
        )}
        <span className="text-zinc-500">
          {page} / {lastPage}
        </span>
        {page < lastPage ? (
          <Link href={href(base, { page: String(page + 1) })} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
            다음 →
          </Link>
        ) : (
          <span />
        )}
      </nav>

      {lastRun?.at && (
        <p className="mt-8 text-center text-xs text-zinc-400">
          마지막 자동 수집 {formatDateTime(lastRun.at)} (새 글 {lastRun.newCount ?? 0}건)
          {pending.count ? ` · 본문 대기 ${pending.count.toLocaleString()}건` : ""}
        </p>
      )}
    </main>
  );
}
