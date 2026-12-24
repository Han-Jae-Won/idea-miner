"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export type FilterOption = { value: string; label: string; href: string };

/** 고르면 바로 그 조건의 주소로 옮겨 가는 선택칸. 칩 여러 줄 대신 써서 목록이 첫 화면에 보이게 한다 */
export function FilterSelect({ label, value, options }: { label: string; value: string; options: FilterOption[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const on = value !== options[0]?.value; // 첫 항목 = 기본값
  return (
    <span className={`relative min-w-0 flex-1 sm:flex-none ${pending ? "animate-pulse opacity-50" : ""}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => {
          const next = options.find((o) => o.value === e.target.value);
          if (next) start(() => router.push(next.href));
        }}
        className={`h-10 w-full cursor-pointer appearance-none truncate rounded-lg border pr-7 pl-2.5 text-[13px] sm:max-w-48 sm:text-sm focus-visible:outline-2 focus-visible:outline-accent ${on ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line-strong bg-background text-soft"}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-background font-normal text-foreground">
            {o.label}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 12 12" width={12} height={12} aria-hidden className={`pointer-events-none absolute top-3.5 right-2.5 ${on ? "text-accent" : "text-muted"}`}>
        <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
