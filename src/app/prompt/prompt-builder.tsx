"use client";

import { useRef, useState } from "react";
import { ASKS, buildPrompt, type Ask, type PromptSource } from "@/lib/benchmark-prompt";

const ALL = Object.keys(ASKS) as Ask[];

export function PromptBuilder({ source }: { source: PromptSource }) {
  const [asks, setAsks] = useState<Ask[]>(ALL);
  const [condition, setCondition] = useState("");
  const [status, setStatus] = useState<"" | "copied" | "failed">("");
  const box = useRef<HTMLTextAreaElement>(null);
  const prompt = buildPrompt(source, asks, condition);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus("copied");
    } catch {
      box.current?.select(); // 복사가 막힌 브라우저에서는 직접 복사할 수 있게 전체를 골라 둔다
      setStatus("failed");
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <fieldset>
        <legend className="text-sm font-semibold">AI에 요청할 것</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
          {ALL.map((a) => (
            <label key={a} className="flex items-center gap-1.5 py-1.5">
              <input
                type="checkbox"
                checked={asks.includes(a)}
                disabled={asks.length === 1 && asks[0] === a} // 하나는 남아 있어야 한다
                onChange={(e) => {
                  setAsks(e.target.checked ? [...asks, a] : asks.filter((x) => x !== a));
                  setStatus("");
                }}
                className="h-4 w-4"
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
          onChange={(e) => {
            setCondition(e.target.value);
            setStatus("");
          }}
          maxLength={300}
          placeholder="예: 혼자 개발, 웹으로, 한 달 안에 첫 버전"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900"
        />
      </label>
      <button onClick={copy} className="rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
        {status === "copied" ? "복사했습니다" : "프롬프트 복사"}
      </button>
      <p role="status" className={status ? "-mt-2 text-xs text-zinc-500" : "sr-only"}>
        {status === "copied" && "쓰는 AI의 대화창에 붙여 넣으세요. 웹 검색을 켜면 더 정확합니다."}
        {status === "failed" && "자동 복사가 막혀 있어 아래 글을 모두 선택해 두었습니다. 직접 복사해 주세요."}
      </p>
      <textarea
        ref={box}
        readOnly
        value={prompt}
        rows={18}
        aria-label="만든 프롬프트"
        className="rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm leading-relaxed dark:border-zinc-700 dark:bg-zinc-900"
      />
    </div>
  );
}
