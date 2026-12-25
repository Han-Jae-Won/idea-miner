"use client";

import { useSyncExternalStore } from "react";

/** 파미의 말을 어디까지 봤는지. 이 기기에만 적어 둔다 */
const KEY = "pami";
type State = { seen: string[]; off: boolean };

const listeners = new Set<() => void>();
let memory: string | null = null; // 저장이 막힌 브라우저에서는 창을 닫을 때까지만 기억한다

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? memory ?? "";
  } catch {
    return memory ?? "";
  }
}

function parse(raw: string): State {
  try {
    const v = JSON.parse(raw) as Partial<State>;
    return { seen: Array.isArray(v.seen) ? v.seen : [], off: v.off === true };
  } catch {
    return { seen: [], off: false };
  }
}

function write(patch: Partial<State>) {
  memory = JSON.stringify({ ...parse(read()), ...patch });
  try {
    localStorage.setItem(KEY, memory);
  } catch {}
  listeners.forEach((f) => f());
}

function subscribe(f: () => void) {
  listeners.add(f);
  window.addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", f);
  };
}

/** 서버와 첫 그림에서는 null. 이미 본 화면에서 말풍선이 번쩍이지 않게 한다 */
export function useGuideState(): State | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return raw === null ? null : parse(raw);
}

export const markSeen = (id: string) => write({ seen: [...new Set([...parse(read()).seen, id])] });
export const setAuto = (on: boolean) => write(on ? { off: false, seen: [] } : { off: true });
