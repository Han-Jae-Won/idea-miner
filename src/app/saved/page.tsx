import type { Metadata } from "next";
import Link from "next/link";
import { BID_COLUMNS, BidItem, type BidItemRow } from "@/components/bid-item";
import { ContestItem } from "@/components/contest-item";
import { NEWS_COLUMNS, NewsItem, type NewsItemRow } from "@/components/news-item";
import { Chip, ChipRow, Empty, LIST, Page, PageTitle, ROW } from "@/components/ui";
import { daysLeft, type ContestRow } from "@/lib/contests";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { articleHref } from "@/lib/path";

export const metadata: Metadata = { title: "저장함 · idea-miner" };

const LIMIT = 1000;
const TABS = { articles: "글", bids: "외주", contests: "공모전", news: "뉴스" } as const;
type Tab = keyof typeof TABS;
const TABLE = { articles: "saved_articles", bids: "saved_bids", contests: "saved_contests", news: "saved_news" } as const;

export default async function SavedPage({ searchParams }: PageProps<"/saved">) {
  const { tab: asked } = await searchParams;
  const tab: Tab = typeof asked === "string" && Object.hasOwn(TABS, asked) ? (asked as Tab) : "articles";
  const keys = Object.keys(TABS) as Tab[];
  const [counts, list] = await Promise.all([
    Promise.all(keys.map((k) => db().from(TABLE[k]).select("created_at", { count: "exact", head: true }))),
    LISTS[tab](),
  ]);
  for (const c of counts) if (c.error) throw c.error;

  return (
    <Page>
      <PageTitle title="저장함" guide="saved" />
      <div className="mt-3">
        <ChipRow label="저장한 종류">
          {keys.map((k, i) => (
            <Chip key={k} href={k === "articles" ? "/saved" : `/saved?tab=${k}`} on={tab === k} count={counts[i].count ?? 0}>
              {TABS[k]}
            </Chip>
          ))}
        </ChipRow>
      </div>
      {list}
    </Page>
  );
}

const LISTS: Record<Tab, () => Promise<React.ReactNode>> = { articles: savedArticles, bids: savedBids, contests: savedContests, news: savedNews };

type SavedRow = {
  article_id: number;
  memo: string;
  created_at: string;
  articles: { title: string; created_at: string | null; topics: string[] };
};

async function savedArticles() {
  const { data, error } = await db()
    .from("saved_articles")
    .select("article_id,memo,created_at,articles!inner(title,created_at,topics)")
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) throw error;
  const rows = (data ?? []) as unknown as SavedRow[];
  if (rows.length === 0) return <Empty action={{ href: "/articles", label: "글 보러 가기" }}>글을 열고 &lsquo;☆ 저장&rsquo;을 누르면 여기에 모입니다.</Empty>;
  return (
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
  );
}

async function savedBids() {
  const { data, error } = await db().from("saved_bids").select(`bids!inner(${BID_COLUMNS})`).order("created_at", { ascending: false }).limit(LIMIT);
  if (error) throw error;
  const rows = (data ?? []) as unknown as { bids: BidItemRow }[];
  if (rows.length === 0) return <Empty action={{ href: "/bids", label: "외주 공고 보러 가기" }}>외주 공고에서 &lsquo;☆ 관심&rsquo;을 누르면 여기에 모입니다.</Empty>;
  const now = new Date();
  return (
    <ul className={`mt-3 ${LIST}`}>
      {rows.map(({ bids: b }) => (
        <BidItem key={b.id} bid={b} saved now={now} showWork />
      ))}
    </ul>
  );
}

async function savedContests() {
  const { data, error } = await db()
    .from("saved_contests")
    .select("contests!inner(id,source,title,host,interests,target,start_date,end_date,url,first_seen_at,prize_first,prize_total)")
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) throw error;
  const rows = (data ?? []) as unknown as { contests: Omit<ContestRow, "d_day"> }[];
  if (rows.length === 0) return <Empty action={{ href: "/contests", label: "공모전 보러 가기" }}>공모전에서 &lsquo;☆ 관심&rsquo;을 누르면 여기에 모입니다.</Empty>;
  const now = new Date();
  return (
    <ul className={`mt-3 ${LIST}`}>
      {rows.map(({ contests: c }) => (
        <ContestItem key={c.id} contest={{ ...c, d_day: daysLeft(c.end_date, now), others: [] }} saved />
      ))}
    </ul>
  );
}

async function savedNews() {
  const { data, error } = await db().from("saved_news").select(`news!inner(${NEWS_COLUMNS})`).order("created_at", { ascending: false }).limit(LIMIT);
  if (error) throw error;
  const rows = (data ?? []) as unknown as { news: NewsItemRow }[];
  if (rows.length === 0) return <Empty action={{ href: "/news", label: "뉴스 보러 가기" }}>뉴스에서 &lsquo;☆ 관심&rsquo;을 누르면 여기에 모입니다.</Empty>;
  return (
    <ul className={`mt-3 ${LIST}`}>
      {rows.map(({ news: n }) => (
        <NewsItem key={n.id} news={n} saved />
      ))}
    </ul>
  );
}
