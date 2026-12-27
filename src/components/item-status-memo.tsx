"use client";

import { useState } from "react";
import { ITEM_STAGE_LABEL, ITEM_STAGE_ORDER, PREP_STEPS, track, trackedOf, trackedStore, type ItemRef, type ItemStage } from "@/lib/activity-store";
import { kstToday } from "@/lib/format";
import { itemKey } from "@/lib/item-ref";
import { dueLabel, planSteps } from "@/lib/prep-plan";
import { TodoToggle } from "./todo";
import { FIELD, SMALL, SMALL_ON } from "./ui";

/** 공모전·외주 한 건의 신청 상태, 오늘 할 일, 신청 준비 목록, 메모. 이 기기에만 저장한다 */
export function ItemStatusMemo(ref: ItemRef) {
  const [open, setOpen] = useState<"" | "prep" | "memo">("");
  const item = trackedOf(trackedStore.useValue() ?? {}, ref);
  const prep = item.prep ?? [];
  const steps = PREP_STEPS[ref.kind];
  const today = kstToday();
  const small = `w-full ${FIELD} text-sm`;

  return (
    <>
        <select
          aria-label={`${ref.title} 신청 상태`}
          value={item.stage}
          onChange={(e) => track(ref, { stage: e.target.value as ItemStage })}
          className={`${item.stage === "none" ? SMALL : SMALL_ON} px-2`}
        >
          {ITEM_STAGE_ORDER.map((s) => (
            <option key={s} value={s} className="bg-background text-foreground">
              {ITEM_STAGE_LABEL[s]}
            </option>
          ))}
        </select>
        <TodoToggle id={itemKey(ref.kind, ref.id)} text={ref.title} href={item.href} />
        <button type="button" aria-expanded={open === "prep"} onClick={() => setOpen(open === "prep" ? "" : "prep")} className={prep.length > 0 ? SMALL_ON : SMALL}>
          신청 준비 {prep.length}/{steps.length}
        </button>
        <button type="button" aria-expanded={open === "memo"} onClick={() => setOpen(open === "memo" ? "" : "memo")} className={SMALL}>
          {item.memo || item.result || item.lesson ? "메모 보기" : "메모"}
        </button>

      {open === "prep" && (
        <ul aria-label="신청 준비 목록" className="w-full rounded-xl border border-line px-3 py-1">
          {planSteps(steps, prep, ref.deadline ?? null, today).map((s) => (
            <li key={s.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={s.done}
                  onChange={(e) => track(ref, { prep: e.target.checked ? [...prep, s.id] : prep.filter((x) => x !== s.id) })}
                  className="h-5 w-5 shrink-0 accent-accent-strong"
                />
                <span className={`min-w-0 flex-1 ${s.done ? "text-muted line-through" : ""}`}>{s.label}</span>
                {s.due && !s.done && <span className="shrink-0 text-xs text-muted">{dueLabel(s.due, today)}</span>}
              </label>
            </li>
          ))}
        </ul>
      )}

      {open === "memo" && (
        <div className="w-full space-y-2 rounded-xl border border-line p-3">
          <input value={item.memo} onChange={(e) => track(ref, { memo: e.target.value })} placeholder="짧은 메모 (예: 팀원 구하기)" aria-label="짧은 메모" className={small} />
          {item.stage === "applied" && (
            <>
              <input value={item.result} onChange={(e) => track(ref, { result: e.target.value })} placeholder="결과 (예: 본선 진출, 탈락)" aria-label="신청 결과" className={small} />
              <input value={item.lesson} onChange={(e) => track(ref, { lesson: e.target.value })} placeholder="배운 점 (다음 신청에 쓸 것)" aria-label="배운 점" className={small} />
            </>
          )}
        </div>
      )}
    </>
  );
}
