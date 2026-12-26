"use client";

import { useState } from "react";
import { FIELD, PRIMARY, SECONDARY } from "@/components/ui";
import { createStore, newId } from "@/lib/browser-store";

export type StickyPain = { id: number; title: string; text: string };
type GroupState = {
  groups: { id: string; name: string }[];
  assign: Record<string, string>; // painKey -> groupId
};

const DEFAULT_STATE: GroupState = {
  groups: [
    { id: "unsorted", name: "미분류" },
    { id: "group-1", name: "자주 나오는 불편" },
    { id: "group-2", name: "만들기 쉬운 불편" },
  ],
  assign: {},
};
const store = createStore<GroupState>("idea-miner:pain-groups:v1", (saved) => {
  const v = saved as GroupState | undefined;
  return v && Array.isArray(v.groups) && v.assign ? v : DEFAULT_STATE;
});

/** 미로(Miro) 스타일 붙임쪽지 보드: 불편 쪽지를 끌어다 비슷한 것끼리 묶고 묶음 이름을 붙인다 */
export function PainBoard({ notes }: { notes: StickyPain[] }) {
  const [open, setOpen] = useState(false);
  const [newGroup, setNewGroup] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);

  const state = store.useValue() ?? DEFAULT_STATE;

  const save = store.set;

  const addGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroup.trim()) return;
    save({
      ...state,
      groups: [...state.groups, { id: newId(), name: newGroup.trim() }],
    });
    setNewGroup("");
  };

  const renameGroup = (id: string, name: string) => {
    save({
      ...state,
      groups: state.groups.map((g) => (g.id === id ? { ...g, name } : g)),
    });
  };

  const moveNote = (noteKey: string, groupId: string) => {
    save({ ...state, assign: { ...state.assign, [noteKey]: groupId } });
  };

  return (
    <section className="mt-4">
      <button type="button" onClick={() => setOpen((v) => !v)} className={open ? PRIMARY : SECONDARY}>
        {open ? "붙임쪽지 보드 닫기" : "붙임쪽지 보드로 묶기 (Miro식)"}
      </button>

      {open && (
        <div className="mt-3 space-y-3 rounded-xl border border-line bg-surface/40 p-3">
          <form onSubmit={addGroup} className="flex gap-2">
            <input
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value)}
              placeholder="새 묶음 이름 (예: 일정 관리, 결제 불편)"
              aria-label="새 묶음 이름"
              className={`min-w-0 flex-1 ${FIELD}`}
            />
            <button type="submit" className={PRIMARY}>
              묶음 추가
            </button>
          </form>

          <div className="grid gap-3 sm:grid-cols-3">
            {state.groups.map((g) => {
              const items = notes.filter((n) => (state.assign[`${n.id}:${n.text.slice(0, 20)}`] ?? "unsorted") === g.id);
              return (
                <div
                  key={g.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragging) {
                      moveNote(dragging, g.id);
                      setDragging(null);
                    }
                  }}
                  className="min-h-40 rounded-xl border border-dashed border-line-strong bg-background p-2.5"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <input
                      value={g.name}
                      onChange={(e) => renameGroup(g.id, e.target.value)}
                      aria-label={`${g.name} 이름 바꾸기`}
                      className="min-w-0 flex-1 bg-transparent text-xs font-bold focus:outline-none"
                    />
                    <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">{items.length}</span>
                  </div>
                  <ul className="space-y-2">
                    {items.map((n) => {
                      const noteKey = `${n.id}:${n.text.slice(0, 20)}`;
                      return (
                        <li
                          key={noteKey}
                          draggable
                          onDragStart={() => setDragging(noteKey)}
                          className="cursor-grab rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs leading-relaxed text-zinc-900 active:cursor-grabbing dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100"
                        >
                          <p className="line-clamp-3">{n.text}</p>
                          <select
                            aria-label="묶음 이동"
                            value={g.id}
                            onChange={(e) => moveNote(noteKey, e.target.value)}
                            className="mt-1.5 w-full rounded border border-amber-300/60 bg-background px-1.5 py-0.5 text-[11px] text-foreground"
                          >
                            {state.groups.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.name}
                              </option>
                            ))}
                          </select>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
