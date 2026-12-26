"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Empty, LIST, ROW } from "@/components/ui";
import { formatDate } from "@/lib/format";
import {
  getIdeaMeta,
  IDEA_STATUS_LABEL,
  IDEA_STATUS_ORDER,
  loadAllIdeaMeta,
  RATING_LABEL,
  RATING_ORDER,
  ratingScore,
  saveIdeaMeta,
  type IdeaMeta,
  type IdeaStatus,
  type RatingLevel,
} from "@/lib/local-store";

export type IdeaListItem = { id: number; body: string; created_at: string };

const subscribeNoop = () => () => {};

function badgeTone(level: RatingLevel): string {
  if (level === "high") return "bg-accent-soft text-accent";
  if (level === "low") return "bg-surface text-muted";
  return "bg-surface text-soft";
}

export function IdeasView({ items }: { items: IdeaListItem[] }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [view, setView] = useState<"list" | "board">("list");
  const [sortBy, setSortBy] = useState<"newest" | "score">("newest");
  const [metaMap, setMetaMap] = useState<Record<string, IdeaMeta>>({});
  const effectiveMap = mounted ? (Object.keys(metaMap).length > 0 ? metaMap : loadAllIdeaMeta()) : {};

  const updateMeta = (id: number, patch: Partial<IdeaMeta>) => {
    const base = loadAllIdeaMeta();
    const current = getIdeaMeta(base, id);
    const next = { ...current, ...patch };
    saveIdeaMeta(id, next);
    setMetaMap({ ...base, [String(id)]: next });
  };

  const sorted = [...items].sort((a, b) => {
    if (sortBy === "score") {
      const diff = ratingScore(getIdeaMeta(effectiveMap, b.id)) - ratingScore(getIdeaMeta(effectiveMap, a.id));
      if (diff !== 0) return diff;
    }
    return b.created_at.localeCompare(a.created_at);
  });

  if (items.length === 0) return <Empty>아직 적은 아이디어가 없습니다.</Empty>;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div role="tablist" aria-label="보기 방식" className="inline-flex rounded-lg bg-surface p-1 text-sm">
          <button
            type="button"
            role="tab"
            aria-selected={view === "list"}
            onClick={() => setView("list")}
            className={`min-h-9 rounded-md px-3 font-medium ${view === "list" ? "bg-background text-foreground shadow-xs" : "text-muted"}`}
          >
            목록 보기
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "board"}
            onClick={() => setView("board")}
            className={`min-h-9 rounded-md px-3 font-medium ${view === "board" ? "bg-background text-foreground shadow-xs" : "text-muted"}`}
          >
            보드 보기
          </button>
        </div>

        <select
          aria-label="정렬"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value === "score" ? "score" : "newest")}
          className="min-h-9 rounded-lg border border-line-strong bg-background px-2.5 text-sm"
        >
          <option value="newest">최신순</option>
          <option value="score">평가 높은 순</option>
        </select>
      </div>

      {view === "list" ? (
        <ul className={`mt-2 ${LIST}`}>
          {sorted.map((r) => {
            const meta = getIdeaMeta(effectiveMap, r.id);
            return (
              <li key={r.id} className="pb-3">
                <Link href={`/ideas/${r.id}`} className={ROW}>
                  <p className="line-clamp-3 whitespace-pre-wrap break-words font-medium leading-snug">{r.body}</p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(r.created_at)} · {IDEA_STATUS_LABEL[meta.status]} · 종합 {ratingScore(meta)}/9점
                  </p>
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-medium ${badgeTone(meta.necessity)}`}>
                    필요성 {RATING_LABEL[meta.necessity]}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 font-medium ${badgeTone(meta.contestFit)}`}>
                    공모 적합 {RATING_LABEL[meta.contestFit]}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 font-medium ${badgeTone(meta.ease)}`}>
                    만들기 쉬움 {RATING_LABEL[meta.ease]}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <RatingSelect
                    label="필요성"
                    value={meta.necessity}
                    onChange={(v) => updateMeta(r.id, { necessity: v })}
                  />
                  <RatingSelect
                    label="공모 적합"
                    value={meta.contestFit}
                    onChange={(v) => updateMeta(r.id, { contestFit: v })}
                  />
                  <RatingSelect
                    label="만들기 쉬움"
                    value={meta.ease}
                    onChange={(v) => updateMeta(r.id, { ease: v })}
                  />
                  <select
                    aria-label="진행 상태"
                    value={meta.status}
                    onChange={(e) => updateMeta(r.id, { status: e.target.value as IdeaStatus })}
                    className="min-h-8 rounded-md border border-line-strong bg-background px-2 text-xs"
                  >
                    {IDEA_STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {IDEA_STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {IDEA_STATUS_ORDER.map((status) => {
            const col = sorted.filter((r) => getIdeaMeta(effectiveMap, r.id).status === status);
            return (
              <section key={status} className="rounded-xl border border-line bg-surface/50 p-3">
                <h2 className="flex items-center justify-between text-sm font-bold">
                  <span>{IDEA_STATUS_LABEL[status]}</span>
                  <span className="text-xs font-normal text-muted">{col.length}</span>
                </h2>
                <ul className="mt-2 space-y-2">
                  {col.map((r) => {
                    const meta = getIdeaMeta(effectiveMap, r.id);
                    return (
                      <li key={r.id} className="rounded-lg border border-line bg-background p-3">
                        <Link href={`/ideas/${r.id}`} className="line-clamp-3 text-sm font-medium leading-snug break-words hover:text-accent">
                          {r.body}
                        </Link>
                        <div className="mt-2 flex flex-wrap gap-1 text-[11px]">
                          <span className={`rounded-full px-2 py-0.5 ${badgeTone(meta.necessity)}`}>필요 {RATING_LABEL[meta.necessity]}</span>
                          <span className={`rounded-full px-2 py-0.5 ${badgeTone(meta.contestFit)}`}>공모 {RATING_LABEL[meta.contestFit]}</span>
                          <span className={`rounded-full px-2 py-0.5 ${badgeTone(meta.ease)}`}>쉬움 {RATING_LABEL[meta.ease]}</span>
                        </div>
                        <select
                          aria-label={`${r.body} 상태 이동`}
                          value={meta.status}
                          onChange={(e) => updateMeta(r.id, { status: e.target.value as IdeaStatus })}
                          className="mt-2 min-h-8 w-full rounded-md border border-line-strong bg-background px-2 text-xs"
                        >
                          {IDEA_STATUS_ORDER.map((s) => (
                            <option key={s} value={s}>
                              {IDEA_STATUS_LABEL[s]}로 이동
                            </option>
                          ))}
                        </select>
                      </li>
                    );
                  })}
                  {col.length === 0 && <li className="py-4 text-center text-xs text-muted">비어 있음</li>}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RatingSelect({ label, value, onChange }: { label: string; value: RatingLevel; onChange: (v: RatingLevel) => void }) {
  return (
    <label className="inline-flex items-center gap-1 text-muted">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as RatingLevel)}
        className="min-h-8 rounded-md border border-line-strong bg-background px-1.5 text-xs text-foreground"
      >
        {RATING_ORDER.map((lv) => (
          <option key={lv} value={lv}>
            {RATING_LABEL[lv]}
          </option>
        ))}
      </select>
    </label>
  );
}
