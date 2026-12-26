import { useSyncExternalStore } from "react";

/**
 * 이 기기의 브라우저(localStorage)에만 적어 두는 저장칸. 한 곳에서 고치면 같은 값을 보는 화면이 모두 함께 바뀐다.
 * parse 는 저장된 값(없으면 undefined)을 쓸 수 있는 모양으로 바꾼다.
 */
export function createStore<T>(key: string, parse: (saved: unknown) => T) {
  const listeners = new Set<() => void>();
  let unsaved: string | null = null; // 저장이 막혔거나 꽉 찼을 때 창을 닫기 전까지만 기억한다
  let last: { raw: string | null; value: T } | null = null;

  const raw = (): string | null => {
    if (unsaved !== null) return unsaved;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const get = (): T => {
    const now = typeof window === "undefined" ? null : raw();
    if (last && last.raw === now) return last.value;
    let saved: unknown;
    try {
      saved = now === null ? undefined : JSON.parse(now);
    } catch {
      saved = undefined;
    }
    last = { raw: now, value: parse(saved) };
    return last.value;
  };

  /** 저장했으면 true, 브라우저가 막았거나 자리가 없으면 false (이 창에서는 그대로 보인다) */
  const set = (next: T): boolean => {
    const text = JSON.stringify(next);
    try {
      window.localStorage.setItem(key, text);
      unsaved = null;
    } catch {
      unsaved = text;
    }
    listeners.forEach((f) => f());
    return unsaved === null;
  };

  const subscribe = (f: () => void) => {
    listeners.add(f);
    window.addEventListener("storage", f);
    return () => {
      listeners.delete(f);
      window.removeEventListener("storage", f);
    };
  };

  /** 서버와 첫 그림에서는 null */
  const useValue = (): T | null => useSyncExternalStore<T | null>(subscribe, get, () => null);

  return { get, set, useValue };
}

export const asList = <T>(saved: unknown): T[] => (Array.isArray(saved) ? (saved as T[]) : []);
export const asRecord = <T>(saved: unknown): Record<string, T> =>
  saved && typeof saved === "object" && !Array.isArray(saved) ? (saved as Record<string, T>) : {};

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
