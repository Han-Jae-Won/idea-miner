"use client";

import { Chip, ChipRow, FIELD, NOTE, SECONDARY } from "@/components/ui";
import { usePromptMode } from "./prompt-mode";

/** 무엇에 대한 프롬프트인지 고르는 칸. 고른 프롬프트 종류(mode)를 다음 화면까지 이어 준다 */
export function TargetPicker({ q, topic, topics, maxLength }: { q: string; topic: string; topics: string[]; maxLength: number }) {
  const mode = usePromptMode();
  const design = mode === "design";
  const apply = mode === "apply";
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
          aria-label={design ? "주제" : "아이디어"}
          placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
          className={FIELD}
        />
        <button className={SECONDARY}>{design ? "이 주제로 만들기" : "이 아이디어로 만들기"}</button>
      </form>
      {design && <p className={`mt-2 ${NOTE}`}>다음 화면에서 아이디어와 꼭 있어야 할 것도 적을 수 있습니다.</p>}
      {apply && <p className={`mt-2 ${NOTE}`}>공모전이나 외주 공고에 낼 글이라면, 그 목록에서 ‘신청 글 쓰기’를 누르면 공고 내용이 함께 들어갑니다.</p>}
      <p className="mt-4 text-sm text-muted">{design ? "주제가" : "아이디어가"} 아직 없으면 분야를 고르세요.</p>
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
