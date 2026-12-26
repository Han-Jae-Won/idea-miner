"use client";

import { useEffect, useState } from "react";

const RESET_MS = 2200;

/** 아무 글이나 한 번 눌러 복사하고 짧은 안내 문구를 보여 주는 공통 버튼 */
export function CopyTextButton({
  text,
  label = "복사하기",
  copiedLabel = "복사했어요",
  failedLabel = "복사 안 돼요",
  notice = "클립보드에 복사했습니다.",
  className = "",
  onCopied,
  onFailed,
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  failedLabel?: string;
  notice?: string;
  className?: string;
  onCopied?: () => void;
  onFailed?: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), RESET_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      onCopied?.();
    } catch {
      setStatus("failed");
      onFailed?.();
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={copy} className={className}>
        {status === "copied" ? copiedLabel : status === "failed" ? failedLabel : label}
      </button>
      {status !== "idle" && (
        <span role="status" aria-live="polite" className={`text-xs font-medium ${status === "copied" ? "text-accent" : "text-red-600 dark:text-red-400"}`}>
          {status === "copied" ? notice : "자동 복사가 막혀 있어요. 직접 복사해 주세요."}
        </span>
      )}
    </span>
  );
}
