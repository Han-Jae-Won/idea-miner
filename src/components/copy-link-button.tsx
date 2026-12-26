"use client";

import { tip } from "./help-tip";
import { useCopy } from "./use-copy";

const LABEL = { idle: "링크 복사", copied: "복사했어요", failed: "복사 안 돼요" } as const;

/** 원문 주소를 클립보드에 넣는다. 목록에 여러 개 놓으므로 결과는 버튼 글자로만 알린다 */
export function CopyLinkButton({ url, className }: { url: string; className: string }) {
  const { status, copy } = useCopy();
  return (
    <button type="button" onClick={() => copy(url)} {...tip("copyLink")} className={className}>
      <span aria-live="polite">{LABEL[status]}</span>
    </button>
  );
}
