"use client";

import Link from "next/link";
import { useState } from "react";
import { DeadlineBadge } from "@/components/deadline-badge";
import { BOARD_STAGES, boardCards, ITEM_STAGE_LABEL, PREP_STEPS, track, trackedStore, type BoardCard } from "@/lib/activity-store";
import { itemHref } from "@/lib/item-ref";
import { daysLeft } from "@/lib/contests";

export type Starred = { id: number; title: string; deadline: string | null };

/** 공모전을 관심·준비 중·제출 완료 칸에 나누어 놓고 옮긴다. 컴퓨터는 끌어서, 휴대폰은 카드의 버튼으로 */
export function ApplicationBoard({ starred }: { starred: Starred[] }) {
  const cards = boardCards(trackedStore.useValue() ?? {}, starred);
  const [dragging, setDragging] = useState<BoardCard | null>(null);
  const [over, setOver] = useState("");
  const now = new Date();

  return (
    <div className="mt-3 border-t border-line pt-3">
      <p className="text-sm text-muted">목록에서 ‘☆ 관심’을 누르거나 상태를 고른 공모전이 여기에 모여요.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {BOARD_STAGES.map((stage) => {
          const column = cards.filter((c) => c.stage === stage);
          return (
            <section
              key={stage}
              aria-label={ITEM_STAGE_LABEL[stage]}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(stage);
              }}
              onDrop={() => {
                if (dragging) track(dragging, { stage });
                setDragging(null);
                setOver("");
              }}
              className={`rounded-xl border p-2 sm:min-h-40 ${dragging && over === stage ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}
            >
              <h3 className="px-1 py-1 text-sm font-bold">
                {ITEM_STAGE_LABEL[stage]} <span className="font-normal text-muted">{column.length}</span>
              </h3>
              <ul className="space-y-2">
                {column.map((c) => (
                  <li
                    key={c.key}
                    draggable
                    onDragStart={() => setDragging(c)}
                    onDragEnd={() => setDragging(null)}
                    className="rounded-lg border border-line bg-background p-2.5 sm:cursor-grab"
                  >
                    <Link href={itemHref("contest", c.title)} draggable={false} className="line-clamp-2 text-sm leading-snug font-medium break-words">
                      {c.title}
                    </Link>
                    <p className="mt-2 flex items-center gap-2 text-xs text-muted">
                      <DeadlineBadge dDay={daysLeft(c.deadline ?? null, now)} />
                      준비 {c.prepDone}/{PREP_STEPS.contest.length}
                    </p>
                    <div role="group" aria-label={`${c.title} 옮기기`} className="mt-1 flex flex-wrap gap-x-3 text-[13px] font-semibold text-accent">
                      {BOARD_STAGES.filter((s) => s !== stage).map((s) => (
                        <button key={s} type="button" onClick={() => track(c, { stage: s })} className="min-h-10">
                          → {ITEM_STAGE_LABEL[s]}
                        </button>
                      ))}
                      {!c.starred && (
                        <button type="button" onClick={() => track(c, { stage: "none" })} className="min-h-10 font-normal text-muted">
                          빼기
                        </button>
                      )}
                    </div>
                  </li>
                ))}
                {column.length === 0 && <li className="px-1 py-3 text-center text-xs text-muted">비어 있어요</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
