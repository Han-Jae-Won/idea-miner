"use client";

import { Chip, ChipRow, FIELD, SECONDARY } from "@/components/ui";
import { usePromptMode } from "./prompt-mode";

/** 무엇에 대한 프롬프트인지 고르는 칸. 고른 프롬프트 종류(mode)를 다음 화면까지 이어 준다 */
export function TargetPicker({ q, topic, topics, maxLength }: { q: string; topic: string; topics: string[]; maxLength: number }) {
  const mode = usePromptMode();
  const suffix = mode === "research" ? "" : `&mode=${mode}`;
  return (
    <>
      <form action="/prompt" className="mt-3 flex flex-col gap-2">
        {mode !== "research" && <input type="hidden" name="mode" value={mode} />}
        <textarea
          key={q}
          name="q"
          required
          defaultValue={q}
          maxLength={maxLength}
          rows={2}
          aria-label="아이디어"
          placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
          className={FIELD}
        />
        <button className={SECONDARY}>이 아이디어로 만들기</button>
      </form>
      <p className="mt-4 text-sm text-muted">아이디어가 아직 없으면 분야를 고르세요.</p>
      <div className="mt-2">
        <ChipRow label="분야" wrap>
          {topics.map((t) => (
            <Chip key={t} href={`/prompt?topic=${encodeURIComponent(t)}${suffix}`} on={topic === t}>
              {t}
            </Chip>
          ))}
        </ChipRow>
      </div>
    </>
  );
}
