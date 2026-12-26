import type { Metadata } from "next";
import { FilterSelect } from "@/components/filter-select";
import { NewsItem } from "@/components/news-item";
import { ResultList } from "@/components/result-list";
import { Chip, ChipRow, LINK, Page, PageTitle, SearchForm } from "@/components/ui";
import { TOPICS } from "@/lib/classify";
import { formatDateTime } from "@/lib/format";
import type { TipId } from "@/lib/help";
import { CLUE_LABEL, type ClueKind } from "@/lib/news";
import { loadNewsPageData } from "@/lib/news-data";
import { hrefMaker, one, pageOf, pickKey } from "@/lib/search-params";

export const metadata: Metadata = { title: "뉴스 실마리 · idea-miner" };

const CLUE_HELP: Record<string, TipId> = { pain: "cluePain", rule: "clueRule", money: "clueMoney", data: "clueData" };

export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const sp = await searchParams;
  const q = one(sp.q);
  const clue = pickKey(sp.clue, { ...CLUE_LABEL, all: "" }, "");
  const topic = pickKey(sp.topic, TOPICS, "");
  const savedOnly = one(sp.saved) === "1";
  const requestedPage = pageOf(sp.page);
  const href = hrefMaker("/news", { q, clue, topic, saved: savedOnly ? "1" : "" });

  const { rows, totalCount, page, lastPage, topics, clueCounts, savedCount, run } = await loadNewsPageData({
    q,
    clue,
    topic,
    savedOnly,
    page: requestedPage,
  });

  return (
    <Page>
      <PageTitle title="뉴스 실마리" guide="news" count={`${totalCount.toLocaleString()}건`}>
        정부 뉴스에서 아이디어가 될 문장을 골랐습니다. 엉뚱한 문장이 섞일 수 있습니다.
      </PageTitle>
      <div className="mt-4 space-y-3">
        <SearchForm action="/news" q={q} placeholder="뉴스 검색" hidden={{ clue, topic, saved: savedOnly ? "1" : "" }} />
        <ChipRow label="실마리">
          {["", ...Object.keys(CLUE_LABEL), "all"].map((c) => (
            <Chip key={c} href={href({ clue: c })} on={clue === c} count={clueCounts[c] ?? 0} help={CLUE_HELP[c]}>
              {c === "" ? "실마리 있음" : c === "all" ? "모든 뉴스" : CLUE_LABEL[c as ClueKind]}
            </Chip>
          ))}
          <Chip href={href({ saved: savedOnly ? "" : "1" })} on={savedOnly} count={savedCount}>
            ★ 관심만
          </Chip>
        </ChipRow>
        <div className="flex gap-2">
          <FilterSelect
            label="분야"
            value={topic}
            options={[
              { value: "", label: "모든 분야", href: href({ topic: "" }) },
              ...topics.map((t) => ({ value: t.name, label: `${t.name} (${t.cnt.toLocaleString()})`, href: href({ topic: t.name }) })),
            ]}
          />
        </div>
      </div>

      {!run && rows.length === 0 && !savedOnly ? (
        <NotReady />
      ) : (
        <ResultList
          rows={rows}
          render={(n) => <NewsItem key={n.id} news={n} saved={n.saved} />}
          empty={savedOnly ? "관심 표시한 뉴스가 없습니다." : "조건에 맞는 뉴스가 없습니다."}
          resetHref={q || topic || clue || savedOnly ? href({ q: "", clue: "", topic: "", saved: "" }) : undefined}
          page={page}
          lastPage={lastPage}
          href={href}
        />
      )}

      <p className="mt-8 text-center text-xs text-muted">
        {run && `마지막 자동 수집 ${formatDateTime(run.at)} · `}출처: 대한민국 정책브리핑(www.korea.kr), 공공누리 제1유형
      </p>
    </Page>
  );
}

/** 뉴스를 한 번도 가져온 적이 없을 때만 나온다. 첫 수집이 끝나면 저절로 사라진다 */
function NotReady() {
  return (
    <section className="mt-6 rounded-xl border border-line p-5 text-sm leading-relaxed">
      <h2 className="font-bold">아직 준비 중이에요</h2>
      <p className="mt-1 text-muted">정부 사이트에서 뉴스를 한 번도 가져오지 못했어요. 아래 세 가지가 끝나면 뉴스가 저절로 나와요.</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        <li>
          <a href="https://www.data.go.kr/data/15095335/openapi.do" target="_blank" rel="noopener noreferrer" className={LINK}>
            뉴스 사용 신청하기 ↗
          </a>{" "}
          (바로 허락돼요)
        </li>
        <li>뉴스를 담을 자리를 데이터베이스에 만들기</li>
        <li>매일 아침 8시쯤 뉴스를 가져올 때까지 기다리기</li>
      </ol>
    </section>
  );
}
