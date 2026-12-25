import Link from "next/link";
import { FilterSelect } from "@/components/filter-select";
import { Chip, ChipRow, Empty, LINK, LIST, Page, PageTitle, Pager, ROW, SearchForm } from "@/components/ui";
import { KIND_LABEL, PLATFORMS, TOPICS, type Kind } from "@/lib/classify";
import { DETAIL_KINDS } from "@/lib/collect";
import { db, type ArticleRow } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { articleHref } from "@/lib/path";

const PAGE_SIZE = 15;
const DEFAULT_KIND = "project"; // 광고가 섞이지 않게 사이드프로젝트를 먼저 보여 준다

type Search = { q?: string; tag?: string; kind?: string; topic?: string; platform?: string; page?: string };

function href(base: Search, patch: Search) {
  const p = new URLSearchParams();
  const merged = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v && !(k === "kind" && v === DEFAULT_KIND)) p.set(k, v);
  const s = p.toString();
  return s ? `/articles?${s}` : "/articles";
}

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<Search> }) {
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
  const tagRows = (tags.data ?? []) as { tag: string; cnt: number }[];
  const filtered = Boolean(q || tag || topic || platform);
  const lastRun = (last.data?.value as { at?: string; newCount?: number } | undefined) ?? undefined;

  return (
    <Page>
      <PageTitle title="글 찾기" guide="articles" />
      <div className="mt-3 space-y-3">
        <SearchForm action="/articles" q={q} placeholder="제목·본문 검색" hidden={{ tag, kind: kind === DEFAULT_KIND ? "" : kind, topic, platform }} />
        <ChipRow label="글 종류">
          {([DEFAULT_KIND, "all", ...Object.keys(KIND_LABEL).filter((k) => k !== DEFAULT_KIND)] as (Kind | "all")[]).map((k) => (
            <Chip key={k} href={href(base, { kind: k, tag: undefined })} on={kind === k} count={(k === "all" ? total.count : kindCounts.get(k)) ?? 0}>
              {k === "all" ? "전체" : KIND_LABEL[k]}
            </Chip>
          ))}
        </ChipRow>
        <div className="flex gap-2">
          <FilterSelect label="분야" value={topic} options={options("모든 분야", topic, Object.keys(TOPICS), (v) => href(base, { topic: v }))} />
          <FilterSelect label="쓰는 곳" value={platform} options={options("쓰는 곳 전체", platform, Object.keys(PLATFORMS), (v) => href(base, { platform: v }))} />
          <FilterSelect
            label="태그"
            value={tag}
            options={options("모든 태그", tag, tagRows.map((t) => t.tag), (v) => href(base, { tag: v }), (v) => {
              const row = tagRows.find((t) => t.tag === v);
              return row ? `#${v} (${row.cnt})` : `#${v}`;
            })}
          />
        </div>
      </div>

      {filtered && (
        <p className="mt-4 flex flex-wrap items-center justify-between gap-x-4 text-sm text-muted">
          <span>
            {kind === "all" ? "전체" : (KIND_LABEL[kind as Kind] ?? kind)}에서 <b className="text-foreground">{count.toLocaleString()}건</b>
          </span>
          <span className="flex gap-4">
            {kind !== "all" && (
              <Link href={href(base, { kind: "all" })} className={`py-2 ${LINK}`}>
                전체에서 찾기
              </Link>
            )}
            <Link href={href({ kind }, {})} className={`py-2 ${LINK}`}>
              조건 지우기
            </Link>
          </span>
        </p>
      )}

      <ul className={`mt-2 ${LIST}`}>
        {rows.map((a) => (
          <li key={a.id}>
            <Link href={articleHref(a.id, here)} className={ROW}>
              <p className="leading-snug font-medium break-words">
                {a.saved_articles && (
                  <span className="mr-1 text-amber-500" role="img" aria-label="저장한 글">
                    ★
                  </span>
                )}
                {kind === "all" && a.kind && a.kind !== "project" && (
                  <span className="mr-1.5 rounded bg-surface px-1.5 py-0.5 align-middle text-[11px] font-normal text-muted">{KIND_LABEL[a.kind as Kind] ?? a.kind}</span>
                )}
                {a.title}
              </p>
              {a.topics?.length > 0 && <p className="mt-1.5 truncate text-[13px] text-accent">{a.topics.join(" · ")}</p>}
              <p className="mt-1 text-xs text-muted">
                {formatDate(a.created_at)} · {a.author_nickname} · 조회 {(a.view_count ?? 0).toLocaleString()}
                {a.note_count ? ` · 댓글 ${a.note_count}` : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {rows.length === 0 && <Empty action={filtered ? { href: href({ kind }, {}), label: "조건 지우기" } : undefined}>조건에 맞는 글이 없습니다.</Empty>}

      <Pager page={page} lastPage={lastPage} href={(n) => href(base, { page: String(n) })} />

      {lastRun?.at && (
        <p className="mt-8 text-center text-xs text-muted">
          마지막 자동 수집 {formatDateTime(lastRun.at)} (새 글 {lastRun.newCount ?? 0}건)
          {pending.count ? ` · 본문 대기 ${pending.count.toLocaleString()}건` : ""}
        </p>
      )}
    </Page>
  );
}

/** 선택칸 항목. 지금 고른 값이 목록에 없으면(드문 태그 등) 함께 넣는다 */
function options(all: string, current: string, values: string[], to: (value: string) => string, label = (value: string) => value) {
  const list = current && !values.includes(current) ? [current, ...values] : values;
  return [{ value: "", label: all, href: to("") }, ...list.map((v) => ({ value: v, label: label(v), href: to(v) }))];
}
