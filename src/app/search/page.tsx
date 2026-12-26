import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CopyTextButton } from "@/components/copy-text-button";
import { DeadlineBadge, daysLeftFromIso } from "@/components/deadline-badge";
import { Empty, LINK, LIST, Page, PageTitle, ROW, SECONDARY, SearchForm } from "@/components/ui";
import { formatWon } from "@/lib/bids";
import { TOPICS } from "@/lib/classify";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { articleHref } from "@/lib/path";
import { searchPromptPresets } from "@/lib/prompt-presets";

export const metadata: Metadata = { title: "통합 검색 · idea-miner" };

type BidHit = { id: string; title: string; agency: string | null; demand_org: string | null; budget: number | null; close_at: string | null };
type PainHit = { id: number; title: string; created_at: string | null; topics: string[]; pains: string[] };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  await connection();
  const sp = await searchParams;
  const rawQ = typeof sp.q === "string" ? sp.q.trim() : "";
  const q = rawQ.replace(/[%_,()"\\]/g, " ").trim();
  const now = new Date();

  let bids: BidHit[] = [];
  let pains: PainHit[] = [];
  const prompts = q ? searchPromptPresets(q) : [];
  const insights = q
    ? Object.keys(TOPICS).filter((name) => name.toLowerCase().includes(q.toLowerCase()) || TOPICS[name as keyof typeof TOPICS].source.toLowerCase().includes(q.toLowerCase()))
    : [];

  if (q) {
    const [bidRes, painRes] = await Promise.all([
      db()
        .from("bids")
        .select("id,title,agency,demand_org,budget,close_at")
        .or(`title.ilike.%${q}%,agency.ilike.%${q}%,demand_org.ilike.%${q}%`)
        .order("close_at", { ascending: true, nullsFirst: false })
        .limit(15),
      db()
        .from("articles")
        .select("id,title,created_at,topics,pains")
        .eq("kind", "project")
        .neq("pains", "{}")
        .or(`title.ilike.%${q}%,body_text.ilike.%${q}%`)
        .order("created_at", { ascending: false, nullsFirst: false })
        .limit(15),
    ]);
    if (bidRes.error) throw bidRes.error;
    if (painRes.error) throw painRes.error;
    bids = (bidRes.data ?? []) as BidHit[];
    pains = (painRes.data ?? []) as PainHit[];
  }

  const total = bids.length + pains.length + insights.length + prompts.length;

  return (
    <Page>
      <PageTitle title="통합 검색" count={q ? `${total.toLocaleString()}건` : undefined}>
        외주 공고·노려볼 분야·불편 모음·AI에게 시킬 말을 제목과 내용으로 한 번에 찾습니다.
      </PageTitle>

      <div className="mt-4">
        <SearchForm action="/search" q={rawQ} placeholder="예: 챗봇, 예약, AI, 요약" hidden={{}} />
      </div>

      {!q && <Empty>검색어를 입력하면 네 가지 화면에서 한 번에 찾아 드립니다.</Empty>}

      {q && total === 0 && (
        <Empty action={{ href: `/articles?q=${encodeURIComponent(q)}`, label: "글 찾기에서 더 찾아보기" }}>
          &lsquo;{rawQ}&rsquo;와 맞는 항목이 없습니다.
        </Empty>
      )}

      {bids.length > 0 && (
        <section className="mt-7">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">외주 공고 ({bids.length})</h2>
            <Link href={`/bids?q=${encodeURIComponent(q)}`} className={`text-sm ${LINK}`}>
              외주 화면으로 →
            </Link>
          </div>
          <ul className={`mt-2 ${LIST}`}>
            {bids.map((b) => (
              <li key={b.id}>
                <Link href={`/bids?q=${encodeURIComponent(b.title)}`} className={ROW}>
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0 flex-1 font-medium leading-snug break-words">{b.title}</span>
                    {b.close_at && <DeadlineBadge dDay={daysLeftFromIso(b.close_at, now)} compact />}
                  </span>
                  <span className="mt-1 block text-xs text-muted">
                    {[formatWon(b.budget), b.demand_org ?? b.agency].filter(Boolean).join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {insights.length > 0 && (
        <section className="mt-7">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">노려볼 분야 ({insights.length})</h2>
            <Link href="/insights" className={`text-sm ${LINK}`}>
              노려볼 분야 화면으로 →
            </Link>
          </div>
          <ul className={`mt-2 ${LIST}`}>
            {insights.map((topic) => (
              <li key={topic}>
                <Link href={`/insights#signals`} className={ROW}>
                  <span className="font-medium">{topic}</span>
                  <span className="mt-0.5 block text-xs text-muted">노려볼 분야 점수표·분석에서 바로 확인</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pains.length > 0 && (
        <section className="mt-7">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">불편 모음 ({pains.length})</h2>
            <Link href="/pains" className={`text-sm ${LINK}`}>
              불편 모음 화면으로 →
            </Link>
          </div>
          <ul className={`mt-2 ${LIST}`}>
            {pains.map((p) => (
              <li key={p.id}>
                <Link href={articleHref(p.id, `/search?q=${encodeURIComponent(rawQ)}`)} className={ROW}>
                  <p className="line-clamp-2 leading-relaxed">{p.pains[0]}</p>
                  <p className="mt-1 truncate text-xs text-muted">
                    {p.title} · {formatDate(p.created_at)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {prompts.length > 0 && (
        <section className="mt-7">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">AI에게 시킬 말 ({prompts.length})</h2>
            <Link href="/prompt" className={`text-sm ${LINK}`}>
              프롬프트 화면으로 →
            </Link>
          </div>
          <ul className="mt-2 space-y-3">
            {prompts.map((p) => (
              <li key={p.id} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-semibold text-accent">{p.category}</span>
                    <Link href={p.href} className="mt-0.5 block font-semibold hover:underline">
                      {p.title}
                    </Link>
                    <p className="mt-1 text-sm text-muted">{p.summary}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <CopyTextButton
                    text={p.body}
                    label="복사하기"
                    copiedLabel="복사됨"
                    notice="복사했습니다."
                    className={`${SECONDARY} min-h-10 px-3 text-[13px]`}
                  />
                  <Link href={p.href} className={`text-sm ${LINK}`}>
                    화면으로 이동 →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
