"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { APP_ROUTES } from "@/lib/routes";

/**
 * Linear 스타일 전역 커맨드 팔레트 (Cmd+K / Ctrl+K 또는 검색 버튼으로 열기).
 * 화면 이름을 쳐서 바로 이동하고, Enter 로 통합 검색(/search)도 실행할 수 있다.
 */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  const needle = q.trim().toLowerCase();
  const hits = APP_ROUTES.filter((r) => !needle || [r.label, r.group, r.keywords, r.href].join(" ").toLowerCase().includes(needle));

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="빠른 이동 검색"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 text-xs font-medium text-muted hover:text-foreground"
      >
        <span>찾기</span>
        <kbd className="rounded bg-background px-1 py-0.5 text-[10px]">⌘K</kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="빠른 화면 이동"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-20 backdrop-blur-xs"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-background shadow-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (hits[0]) go(hits[0].href);
                else if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
              }}
            >
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="화면 이름 또는 검색어 입력 (예: 공모, 프롬프트)"
                aria-label="화면 이름 또는 검색어 입력"
                className="w-full border-b border-line bg-background px-4 py-3 text-base focus:outline-none"
              />
            </form>
            <ul className="max-h-72 overflow-y-auto p-2">
              {hits.map((r) => (
                <li key={r.href}>
                  <button
                    type="button"
                    onClick={() => go(r.href)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-surface"
                  >
                    <span className="font-medium">{r.label}</span>
                    <span className="text-xs text-muted">{r.group}</span>
                  </button>
                </li>
              ))}
              {q.trim() && (
                <li>
                  <button
                    type="button"
                    onClick={() => go(`/search?q=${encodeURIComponent(q.trim())}`)}
                    className="mt-1 flex w-full items-center justify-between rounded-lg border-t border-line px-3 py-2.5 text-left text-sm font-semibold text-accent hover:bg-surface"
                  >
                    <span>&lsquo;{q.trim()}&rsquo; 통합 검색하기</span>
                    <span className="text-xs">→</span>
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
