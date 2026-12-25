"use client";

import { useRef, useState } from "react";
import { FIELD, PRIMARY } from "@/components/ui";
import { ASKS, buildPrompt, MODES, type Ask, type PromptSource } from "@/lib/benchmark-prompt";
import { usePromptMode } from "./prompt-mode";

export function PromptBuilder({ source }: { source: PromptSource }) {
  const mode = usePromptMode();
  const all: readonly Ask[] = MODES[mode].asks;
  const [off, setOff] = useState<Ask[]>([]); // 끈 항목만 기억해서 종류를 오가도 고른 것이 남는다
  const asks = all.filter((a) => !off.includes(a));
  const [condition, setCondition] = useState("");
  const [result, setResult] = useState<{ prompt: string; ok: boolean } | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const prompt = buildPrompt(source, asks, condition, mode);
  // 복사한 뒤 내용이 바뀌면 "복사했습니다"를 지운다
  const status = result?.prompt !== prompt ? "" : result.ok ? "copied" : "failed";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setResult({ prompt, ok: true });
    } catch {
      box.current?.select(); // 복사가 막힌 브라우저에서는 직접 복사할 수 있게 전체를 골라 둔다
      setResult({ prompt, ok: false });
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <fieldset>
        <legend className="text-sm font-semibold">AI에 요청할 것</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
          {all.map((a) => (
            <label key={a} className="flex items-center min-h-11 gap-2">
              <input
                type="checkbox"
                checked={asks.includes(a)}
                disabled={asks.length === 1 && asks[0] === a} // 하나는 남아 있어야 한다
                onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== a) : [...off, a])}
                className="h-5 w-5 accent-accent-strong"
              />
              {ASKS[a]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        내 조건 (비워 두어도 됩니다)
        <input
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          maxLength={300}
          placeholder={mode === "design" ? "예: 혼자 개발, Next.js와 Supabase, 한 달" : "예: 혼자 개발, 웹으로, 한 달 안에 첫 버전"}
          className={`${FIELD} font-normal`}
        />
      </label>
      <button onClick={copy} className={PRIMARY}>
        {status === "copied" ? "복사했습니다" : "프롬프트 복사"}
      </button>
      <p role="status" className={status ? "-mt-2 text-xs text-muted" : "sr-only"}>
        {status === "copied" && "쓰는 AI의 대화창에 붙여 넣으세요. 웹 검색을 켜면 더 정확합니다."}
        {status === "failed" && "자동 복사가 막혀 있어 아래 글을 모두 선택해 두었습니다. 직접 복사해 주세요."}
      </p>
      <textarea
        ref={box}
        readOnly
        value={prompt}
        rows={18}
        aria-label="만든 프롬프트"
        className="rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm leading-relaxed"
      />
    </div>
  );
}
