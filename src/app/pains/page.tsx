import type { Metadata } from "next";
import Link from "next/link";
import { Chip, ChipRow, Empty, LINK, LIST, Page, PageTitle, Pager, ROW, SECONDARY } from "@/components/ui";
import { TOPICS } from "@/lib/classify";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { articleHref } from "@/lib/path";
import { PainBoard } from "./pain-board";

export const metadata: Metadata = { title: "불편 모음 · idea-miner" };

const PAGE_SIZE = 30;

type PainRow = { id: number; title: string; created_at: string | null; topics: string[]; pains: string[] };

function href(topic: string, page = 1): string {
  const p = new URLSearchParams();
  if (topic) p.set("topic", topic);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `/pains?${s}` : "/pains";
}

function painToIdeaHref(r: PainRow): string {
  const draft = `[${r.title}]\n${r.pains.join("\n")}`;
  return `/ideas?draft=${encodeURIComponent(draft.slice(0, 1800))}`;
}

export default async function PainsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const topic = typeof sp.topic === "string" && Object.hasOwn(TOPICS, sp.topic) ? sp.topic : "";

  // 불편 문장이 있는 글은 수백 건이라 한 번에 읽고 여기서 거른다 (분야 칩의 건수도 같이 계산)
  const { data, error } = await db()
    .from("articles")
    .select("id,title,created_at,topics,pains")
    .eq("kind", "project")
    .neq("pains", "{}")
    .order("created_at", { ascending: false, nullsFirst: false })
    .limit(1000);
  if (error) throw error;
  const all = (data ?? []) as PainRow[];

  const counts = Object.keys(TOPICS)
    .map((name) => ({ name, cnt: all.filter((r) => r.topics.includes(name)).length }))
    .filter((t) => t.cnt > 0)
    .sort((a, b) => b.cnt - a.cnt);
  const found = topic ? all.filter((r) => r.topics.includes(topic)) : all;
  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(lastPage, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const rows = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Page>
      <PageTitle title="불편 모음" guide="pains" count={`${found.length.toLocaleString()}개`}>
        만든 사람이 불편했다고 적은 문장입니다. 엉뚱한 문장이 섞일 수 있습니다.
      </PageTitle>
      <div className="mt-4">
        <ChipRow label="분야">
          <Chip href={href("")} on={!topic} count={all.length}>
            전체
          </Chip>
          {counts.map((t) => (
            <Chip key={t.name} href={href(t.name)} on={topic === t.name} count={t.cnt}>
              {t.name}
            </Chip>
          ))}
        </ChipRow>
      </div>
      {topic && (
        <Link href={`/prompt?topic=${encodeURIComponent(topic)}`} className={`mt-2 inline-flex min-h-11 items-center text-sm ${LINK}`}>
          {topic} 분야로 AI에게 시킬 말 만들기 →
        </Link>
      )}
      <PainBoard notes={rows.flatMap((r) => r.pains.map((text) => ({ id: r.id, title: r.title, text })))} />
      <ul className={`mt-2 ${LIST}`}>
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={articleHref(r.id, href(topic, page))} className={ROW}>
              {r.pains.map((s) => (
                <p key={s} className="mb-1.5 break-words leading-relaxed">
                  {s}
                </p>
              ))}
              <p className="truncate text-sm text-soft">{r.title}</p>
              <p className="mt-0.5 text-xs text-muted">
                {formatDate(r.created_at)}
                {r.topics.length > 0 && ` · ${r.topics.join(" · ")}`}
              </p>
            </Link>
            <div className="flex flex-wrap gap-2 pb-3.5">
              <Link href={painToIdeaHref(r)} className={`${SECONDARY} min-h-10 px-3 text-[13px]`}>
                아이디어로 옮기기
              </Link>
              <Link
                href={`/prompt?mode=design&q=${encodeURIComponent(`[${r.title}] ${r.pains.join(" ")}`.slice(0, 480))}`}
                className={`${SECONDARY} min-h-10 px-3 text-[13px]`}
              >
                프롬프트로 다듬기
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {rows.length === 0 && (
        <Empty example="누가(직장인) · 언제(교대근무표 바뀔 때) · 어디서(단톡방) · 무엇을(일정 확인) · 왜(헷갈려서) 불편한지 적어 둔 글이 모입니다.">
          아직 모은 문장이 없습니다.
        </Empty>
      )}
      <Pager page={page} lastPage={lastPage} href={(n) => href(topic, n)} />
    </Page>
  );
}
