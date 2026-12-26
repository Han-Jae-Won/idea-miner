"use client";

import { useSearchParams } from "next/navigation";
import { tip } from "@/components/help-tip";
import { MODES, toMode, type Mode } from "@/lib/benchmark-prompt";

/** 지금 고른 프롬프트 종류. 주소의 ?mode= 를 따르므로 링크로 바로 열 수 있다 */
export function usePromptMode(): Mode {
  return toMode(useSearchParams().get("mode"));
}

/** 자료는 종류와 상관없이 같으므로 서버에 다시 묻지 않고 주소만 바꾼다 */
export function ModeTabs() {
  const params = useSearchParams();
  const mode = usePromptMode();
  const pick = (next: Mode) => {
    const p = new URLSearchParams(params);
    if (next === "research") p.delete("mode");
    else p.set("mode", next);
    const s = p.toString();
    window.history.replaceState(null, "", s ? `/prompt?${s}` : "/prompt");
  };
  return (
    <div role="group" aria-label="무엇을 시킬지" className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-surface p-1">
      {(Object.keys(MODES) as Mode[]).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => pick(m)}
          {...tip(m)}
          className={`min-h-11 rounded-md px-1 text-[13px] leading-tight sm:text-sm ${mode === m ? "bg-background font-semibold shadow-sm" : "text-muted"}`}
        >
          {MODES[m].label}
        </button>
      ))}
    </div>
  );
}
