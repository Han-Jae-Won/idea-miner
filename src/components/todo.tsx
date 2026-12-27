"use client";

import Link from "next/link";
import { useState } from "react";
import { trackedStore } from "@/lib/activity-store";
import { kstToday } from "@/lib/format";
import { addTodo, todosOf, todoStore, toggleDone, type Todo } from "@/lib/workspace-store";
import type { PlanSource } from "@/lib/prep-plan";
import { HelpTip } from "./help-tip";
import { PrepSchedule, usePlans } from "./prep-schedule";
import { FIELD, LINK, PRIMARY, SMALL, SMALL_ON } from "./ui";

/** 오늘 할 일. 저장된 것을 아직 읽기 전이면 null */
export function useTodos(): Todo[] | null {
  const stored = todoStore.useValue();
  const tracked = trackedStore.useValue();
  return tracked === null ? null : todosOf(stored, tracked, kstToday());
}

const current = () => todosOf(todoStore.get(), trackedStore.get(), kstToday());

/** 공모전·외주·통찰의 항목을 오늘 할 일에 넣고 빼는 버튼 */
export function TodoToggle({ id, text, href }: { id: string; text: string; href: string }) {
  const on = useTodos()?.some((t) => t.id === id) ?? false;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => todoStore.set(on ? current().filter((t) => t.id !== id) : addTodo(current(), { id, text, href }))}
      className={on ? SMALL_ON : SMALL}
    >
      {on ? "✓ 오늘 할 일" : "+ 오늘 할 일"}
    </button>
  );
}

/** 홈의 오늘 할 일: 직접 적거나 다른 화면에서 넣은 것, 그리고 신청할 공고의 준비 일정을 하나씩 끝낸다 */
export function TodoList({ starred }: { starred: PlanSource[] }) {
  const plans = usePlans(starred);
  const todos = useTodos();
  const [text, setText] = useState("");
  const list = todos ?? [];
  const left = list.filter((t) => !t.doneOn).length + (plans?.plans.filter((p) => p.next.due === plans.today).length ?? 0);

  return (
    <section id="today" aria-label="오늘 할 일" className="mt-5 rounded-xl border border-line p-4">
      <h2 className="text-lg font-bold">
        오늘 할 일 {left > 0 && <span className="text-sm font-normal text-muted">{left}개 남음</span>} <HelpTip id="today" />
      </h2>
      {list.length > 0 && (
        <ul className="mt-2 divide-y divide-line">
          {list.map((t) => (
            <li key={t.id} className="flex items-center gap-2">
              <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={Boolean(t.doneOn)} onChange={() => todoStore.set(toggleDone(current(), t.id))} className="h-5 w-5 shrink-0 accent-accent-strong" />
                <span className={`line-clamp-2 min-w-0 text-[15px] leading-snug break-words ${t.doneOn ? "text-muted line-through" : ""}`}>{t.text}</span>
              </label>
              {t.href && (
                <Link href={t.href} aria-label={`${t.text} 열기`} className={`inline-flex min-h-11 shrink-0 items-center px-1 text-sm ${LINK}`}>
                  열기
                </Link>
              )}
              <button
                type="button"
                aria-label={`${t.text} 지우기`}
                onClick={() => todoStore.set(current().filter((x) => x.id !== t.id))}
                className="flex h-11 w-9 shrink-0 items-center justify-center text-muted hover:text-foreground"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          todoStore.set(addTodo(current(), { text }));
          setText("");
        }}
        className="mt-2 flex gap-2"
      >
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} enterKeyHint="done" aria-label="오늘 할 일 적기" placeholder="예: 신청서 첫 줄 쓰기" className={`min-w-0 flex-1 ${FIELD}`} />
        <button className={`shrink-0 ${PRIMARY}`}>추가</button>
      </form>
      {plans && <PrepSchedule {...plans} />}
    </section>
  );
}
