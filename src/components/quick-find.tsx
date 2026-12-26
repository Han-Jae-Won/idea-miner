"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { FindHit } from "@/app/api/find/route";
import { ROUTES, ROUTE_IDS, to } from "@/lib/routes";

const WAIT_MS = 200;
const SCREENS: FindHit[] = ROUTE_IDS.map((id) => ({ kind: "화면", title: ROUTES[id].label, sub: ROUTES[id].group, href: ROUTES[id].href }));
const WORDS = ROUTE_IDS.map((id) => `${ROUTES[id].label} ${ROUTES[id].group} ${ROUTES[id].keywords}`.toLowerCase());

/** 화면 맨 위의 검색 칸 하나로 화면·공모전·외주·아이디어·불편을 찾아 바로 옮겨 간다 (Ctrl+K, ⌘K) */
export function QuickFind({ className }: { className: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; hits: FindHit[]; failed?: boolean }>({ q: "", hits: [] });
  const [at, setAt] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const needle = q.trim();
  useEffect(() => {
    if (!open || !needle) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/find?q=${encodeURIComponent(needle)}`, { signal: stop.signal });
        if (!res.ok || res.redirected) throw new Error(String(res.status));
        setFound({ q: needle, ...((await res.json()) as { hits: FindHit[] }) });
      } catch {
        if (!stop.signal.aborted) setFound({ q: needle, hits: [], failed: true });
      }
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [open, needle]);

  const waiting = needle !== "" && found.q !== needle;
  const hits = [
    ...SCREENS.filter((_, i) => needle.toLowerCase().split(/\s+/).every((w) => WORDS[i].includes(w))),
    ...(needle ? found.hits : []), // 다음 글자를 치는 동안에는 앞의 결과를 남겨 둔다
    ...(needle ? [{ kind: "모두", title: `‘${needle}’ 통합 검색하기`, sub: "", href: to("search", { q: needle }) }] : []),
  ];
  const active = Math.min(at, hits.length - 1);

  const close = () => {
    setOpen(false);
    setQ("");
    setAt(0);
    button.current?.focus();
  };
  const go = (href: string) => {
    close();
    router.push(href);
  };
  const move = (step: number) => {
    const next = (active + step + hits.length) % hits.length;
    setAt(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <>
      <button ref={button} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={`items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm text-muted hover:text-foreground ${className}`}>
        <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden className="shrink-0">
          <circle cx="11" cy="11" r="7" />
          <path d="M16.5 16.5L21 21" />
        </svg>
        <span className="truncate sm:hidden">공모전, 외주, 아이디어, 화면 찾기</span>
        <span className="hidden sm:inline">찾기</span>
      </button>

      {open &&
        // 메뉴의 흐림 효과(backdrop-filter) 안에 두면 화면 전체를 덮지 못해 body 에 그린다
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="빠른 찾기" onClick={close} className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-3 pt-14 sm:pt-20">
            <div onClick={(e) => e.stopPropagation()} className="flex max-h-[75dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-background shadow-2xl">
              <div className="flex items-center border-b border-line">
                <input
                  autoFocus
                  type="search"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setAt(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return; // 한글을 조합하는 중의 Enter 는 글자를 끝내는 것이다
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      move(e.key === "ArrowDown" ? 1 : -1);
                    } else if (e.key === "Enter" && hits[active]) {
                      e.preventDefault();
                      go(hits[active].href);
                    } else if (e.key === "Escape") close();
                  }}
                  maxLength={100}
                  enterKeyHint="go"
                  role="combobox"
                  aria-expanded
                  aria-controls="quick-find-list"
                  aria-activedescendant={`quick-find-${active}`}
                  aria-label="찾을 말"
                  placeholder="무엇을 찾으세요?"
                  className="min-w-0 flex-1 bg-background px-4 py-3.5 text-base"
                  style={{ outline: "none" }} // 창 전체가 입력 칸이라 테두리가 따로 필요 없다
                />
                <button type="button" onClick={close} className="min-h-11 shrink-0 px-4 text-sm text-muted">
                  닫기
                </button>
              </div>
              <ul ref={list} id="quick-find-list" role="listbox" aria-label="찾은 것" className="overflow-y-auto p-2">
                {hits.map((h, i) => (
                  <li
                    key={`${h.kind}|${h.href}`}
                    id={`quick-find-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onClick={() => go(h.href)}
                    className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-surface ${i === active ? "bg-surface" : ""}`}
                  >
                    <span className="w-13 shrink-0 text-xs font-semibold text-accent">{h.kind}</span>
                    <span className="line-clamp-2 min-w-0 flex-1 leading-snug font-medium break-words">{h.title}</span>
                    {h.sub && <span className="shrink-0 text-xs text-muted">{h.sub}</span>}
                  </li>
                ))}
              </ul>
              <p role="status" className="px-5 pb-3 text-xs text-muted empty:hidden">
                {waiting ? "찾는 중…" : needle && found.failed ? "지금은 화면 이름만 찾을 수 있어요. 잠시 뒤 다시 해 보세요." : ""}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
