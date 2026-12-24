import type { Metadata } from "next";
import Link from "next/link";
import { TOPICS } from "@/lib/classify";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { articleHref } from "@/lib/path";

export const metadata: Metadata = { title: "불편 모음 · idea-miner" };

const PAGE_SIZE = 30;
const CHIP = "shrink-0 rounded-full px-3 py-1";
const CHIP_ON = "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900";
const CHIP_OFF = "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300";
const PAGER = "rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700";

type PainRow = { id: number; title: string; created_at: string | null; topics: string[]; pains: string[] };

function href(topic: string, page = 1): string {
  const p = new URLSearchParams();
  if (topic) p.set("topic", topic);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `/pains?${s}` : "/pains";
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
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-16">
      <Link href="/" className="text-sm text-zinc-500">
        ← 목록
      </Link>
      <h1 className="mt-2 text-xl font-bold">
        불편 모음 <span className="text-sm font-normal text-zinc-500">{found.length}</span>
      </h1>
      <p className="mt-1 text-xs text-zinc-500">
        사이드프로젝트 글에서 만든 사람이 불편했다고 적은 문장입니다. 단어로 골라서 엉뚱한 문장이 섞이거나 빠질 수 있습니다.
      </p>
      <nav aria-label="분야" className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
        <Link href={href("")} aria-current={!topic || undefined} className={`${CHIP} ${!topic ? CHIP_ON : CHIP_OFF}`}>
          전체 <span className="opacity-60">{all.length}</span>
        </Link>
        {counts.map((t) => (
          <Link key={t.name} href={href(t.name)} aria-current={topic === t.name || undefined} className={`${CHIP} ${topic === t.name ? CHIP_ON : CHIP_OFF}`}>
            {t.name} <span className="opacity-60">{t.cnt}</span>
          </Link>
        ))}
      </nav>
      {topic && (
        <Link href={`/prompt?topic=${encodeURIComponent(topic)}`} className="mt-3 block text-sm font-semibold text-blue-600 dark:text-blue-400">
          {topic} 분야로 AI 프롬프트 만들기 →
        </Link>
      )}
      <ul className="mt-2 divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={articleHref(r.id, href(topic, page))} className="block py-4">
              {r.pains.map((s) => (
                <p key={s} className="mb-1.5 break-words leading-relaxed">
                  {s}
                </p>
              ))}
              <p className="truncate text-sm text-zinc-600 dark:text-zinc-400">{r.title}</p>
              <p className="mt-0.5 text-xs text-zinc-500">
                {formatDate(r.created_at)}
                {r.topics.length > 0 && ` · ${r.topics.join(" · ")}`}
              </p>
            </Link>
          </li>
        ))}
        {rows.length === 0 && <li className="py-10 text-center text-sm text-zinc-500">아직 모은 문장이 없습니다.</li>}
      </ul>
      {lastPage > 1 && (
        <nav aria-label="페이지" className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={href(topic, page - 1)} className={PAGER}>
              ← 이전
            </Link>
          ) : (
            <span />
          )}
          <span className="text-zinc-500">
            {page} / {lastPage}
          </span>
          {page < lastPage ? (
            <Link href={href(topic, page + 1)} className={PAGER}>
              다음 →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </main>
  );
}
