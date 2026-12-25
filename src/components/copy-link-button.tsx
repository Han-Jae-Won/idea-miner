"use client";

import { useEffect, useState } from "react";
import { tip } from "./help-tip";

const LABEL = { idle: "링크 복사", copied: "복사했어요", failed: "복사 안 돼요" } as const;
const RESET_MS = 2000;

/** 원문 주소를 클립보드에 넣고 잠깐 결과를 보여 준다 */
export function CopyLinkButton({ url, className }: { url: string; className: string }) {
  const [status, setStatus] = useState<{ value: keyof typeof LABEL }>({ value: "idle" });

  useEffect(() => {
    if (status.value === "idle") return;
    const timer = setTimeout(() => setStatus({ value: "idle" }), RESET_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus({ value: "copied" });
    } catch {
      setStatus({ value: "failed" });
    }
  };

  return (
    <button type="button" onClick={copy} {...tip("copyLink")} className={className}>
      <span aria-live="polite">{LABEL[status.value]}</span>
    </button>
  );
}
