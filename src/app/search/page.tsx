import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CopyTextButton } from "@/components/copy-text-button";
import { Tags } from "@/components/tags";
import { Empty, LINK, LIST, Page, PageTitle, ROW, SECONDARY, SearchForm } from "@/components/ui";
import { formatWon } from "@/lib/bids";
import { TOPICS } from "@/lib/classify";
import { itemHref } from "@/lib/item-ref";
import { findItems } from "@/lib/find";
import { contestTags, daysLeftFromIso, deadlineTag } from "@/lib/item-tags";
import { to } from "@/lib/routes";
import { one } from "@/lib/search-params";
import { formatDate } from "@/lib/format";
import { articleHref } from "@/lib/path";
import { searchPromptPresets } from "@/lib/prompt-presets";

export const metadata: Metadata = { title: "통합 검색 · idea-miner" };

const LIMIT = 15;

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  await connection();
  const q = one((await searchParams).q).slice(0, 100);
  const now = new Date();

  const { contests, bids, ideas, pains } = await findItems(q, LIMIT);
  const prompts = searchPromptPresets(q);
  const insights = q ? Object.entries(TOPICS).flatMap(([name, words]) => (`${name} ${words.source}`.toLowerCase().includes(q.toLowerCase()) ? [name] : [])) : [];
  const total = contests.length + bids.length + ideas.length + pains.length + insights.length + prompts.length;

  return (
    <Page>
      <PageTitle title="통합 검색" count={q ? `${total.toLocaleString()}건` : undefined}>
        공모전·외주 공고·내 아이디어·노려볼 분야·불편 모음·AI에게 시킬 말을 한 번에 찾습니다.
      </PageTitle>

      <div className="mt-4">
        <SearchForm action={to("search")} q={q} placeholder="예: 챗봇, 예약, AI, 요약" hidden={{}} />
      </div>

      {!q && <Empty>검색어를 입력하면 여러 화면에서 한 번에 찾아 드립니다.</Empty>}

      {q && total === 0 && <Empty action={{ href: to("articles", { q }), label: "글 찾기에서 더 찾아보기" }}>&lsquo;{q}&rsquo;와 맞는 항목이 없습니다.</Empty>}

      <Hits title="공모전" more={{ href: to("contests", { q }), label: "공모 화면으로" }} rows={contests}>
        {(c) => (
          <Link key={c.id} href={itemHref("contest", c.title)} className={ROW}>
            <span className="block font-medium leading-snug break-words">{c.title}</span>
            <Tags tags={contestTags(c)} />
          </Link>
        )}
      </Hits>

      <Hits title="외주 공고" more={{ href: to("bids", { q, work: "all" }), label: "외주 화면으로" }} rows={bids}>
        {(b) => (
          <Link key={b.id} href={itemHref("bid", b.title)} className={ROW}>
            <span className="block font-medium leading-snug break-words">{b.title}</span>
            <Tags tags={[deadlineTag(daysLeftFromIso(b.close_at, now)), { text: formatWon(b.budget), tone: "strong" }]} />
            <span className="mt-1 block text-xs text-muted">{b.demand_org ?? b.agency}</span>
          </Link>
        )}
      </Hits>

      <Hits title="내 아이디어" more={{ href: to("ideas"), label: "아이디어 화면으로" }} rows={ideas}>
        {(i) => (
          <Link key={i.id} href={`/ideas/${i.id}`} className={ROW}>
            <span className="line-clamp-2 font-medium leading-snug break-words">{i.body}</span>
          </Link>
        )}
      </Hits>

      <Hits title="노려볼 분야" more={{ href: to("insights"), label: "노려볼 분야 화면으로" }} rows={insights}>
        {(topic) => (
          <Link key={topic} href={`${to("insights")}#signals`} className={ROW}>
            <span className="font-medium">{topic}</span>
            <span className="mt-0.5 block text-xs text-muted">점수표에서 확인하기</span>
          </Link>
        )}
      </Hits>

      <Hits title="불편 모음" more={{ href: to("pains"), label: "불편 모음 화면으로" }} rows={pains}>
        {(p) => (
          <Link key={p.id} href={articleHref(p.id, to("search", { q }))} className={ROW}>
            <span className="line-clamp-2 leading-relaxed">{p.pains[0]}</span>
            <span className="mt-1 block truncate text-xs text-muted">
              {p.title} · {formatDate(p.created_at)}
            </span>
          </Link>
        )}
      </Hits>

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

function Hits<T>({ title, more, rows, children }: { title: string; more: { href: string; label: string }; rows: T[]; children: (row: T) => React.ReactElement }) {
  if (rows.length === 0) return null;
  return (
    <section className="mt-7">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">
          {title} ({rows.length})
        </h2>
        <Link href={more.href} className={`text-sm ${LINK}`}>
          {more.label} →
        </Link>
      </div>
      <div className={`mt-2 ${LIST}`}>{rows.map(children)}</div>
    </section>
  );
}
