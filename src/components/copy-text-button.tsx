"use client";

import { useCopy } from "./use-copy";

/** 아무 글이나 한 번 눌러 복사하고 짧은 안내 문구를 보여 주는 공통 버튼 */
export function CopyTextButton({
  text,
  label = "복사하기",
  copiedLabel = "복사했어요",
  notice = "클립보드에 복사했습니다.",
  className = "",
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  notice?: string;
  className?: string;
}) {
  const { status, copy } = useCopy();
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={() => copy(text)} className={className}>
        {status === "copied" ? copiedLabel : status === "failed" ? "복사 안 돼요" : label}
      </button>
      {status !== "idle" && (
        <span role="status" aria-live="polite" className={`text-xs font-medium ${status === "copied" ? "text-accent" : "text-red-600 dark:text-red-400"}`}>
          {status === "copied" ? notice : "자동 복사가 막혀 있어요. 직접 복사해 주세요."}
        </span>
      )}
    </span>
  );
}
