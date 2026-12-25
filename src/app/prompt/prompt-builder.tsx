"use client";

import { useRef, useState } from "react";
import { FIELD, NOTE, PRIMARY } from "@/components/ui";
import { ASKS, buildDesignPrompt, buildPrompt, firstDraft, MODES, type Ask, type PromptSource } from "@/lib/benchmark-prompt";
import { usePromptMode } from "./prompt-mode";

const LABEL = "flex flex-col gap-1 text-sm font-semibold";

export function PromptBuilder({ source }: { source: PromptSource }) {
  const mode = usePromptMode();
  const all: readonly Ask[] = MODES[mode].asks;
  const [off, setOff] = useState<Ask[]>([]); // 끈 항목만 기억해서 종류를 오가도 고른 것이 남는다
  const asks = all.filter((a) => !off.includes(a));
  const [draft, setDraft] = useState(() => firstDraft(source));
  const [condition, setCondition] = useState("");
  const [result, setResult] = useState<{ prompt: string; ok: boolean } | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const prompt = mode === "design" ? buildDesignPrompt(source, asks, draft, condition) : buildPrompt(source, asks, condition);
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
      {mode === "design" && (
        <>
          <p className={NOTE}>아는 만큼만 적으세요. 빈 칸은 AI가 채우도록 요청합니다.</p>
          <label className={LABEL}>
            주제
            <input
              value={draft.topic}
              onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
              maxLength={200}
              placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
              className={`${FIELD} font-normal`}
            />
          </label>
          <label className={LABEL}>
            아이디어
            <textarea
              value={draft.idea}
              onChange={(e) => setDraft({ ...draft, idea: e.target.value })}
              maxLength={2000}
              rows={3}
              placeholder="예: 근무표 사진을 올리면 달력으로 바꿔 주고, 가족 휴대폰 위젯에 오늘 근무가 보인다"
              className={`${FIELD} font-normal`}
            />
          </label>
          <label className={LABEL}>
            꼭 있어야 할 것
            <textarea
              value={draft.requirements}
              onChange={(e) => setDraft({ ...draft, requirements: e.target.value })}
              maxLength={4000}
              rows={4}
              placeholder={"한 줄에 하나씩\n예: 근무가 바뀌면 가족에게 알림이 간다\n로그인 없이 링크로 볼 수 있다"}
              className={`${FIELD} font-normal`}
            />
          </label>
        </>
      )}
      <fieldset>
        <legend className="text-sm font-semibold">AI에게 물어볼 것</legend>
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
      <label className={LABEL}>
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
        {status === "copied" ? "복사했습니다" : "복사하기"}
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
        aria-label="AI에게 시킬 말"
        className="rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm leading-relaxed"
      />
    </div>
  );
}
