"use client";

import Link from "next/link";
import { getRecentItems, ITEM_STAGE_LABEL, trackedStore } from "@/lib/activity-store";
import { itemHref } from "@/lib/item-ref";

/** 최근 상태나 메모를 남긴 공고를 홈에서 바로 이어서 연다 */
export function ContinueSection() {
  const items = getRecentItems(trackedStore.useValue() ?? {}, 4);
  if (items.length === 0) return null;
  return (
    <section aria-label="이어서 보기" className="mt-6 rounded-xl border border-line p-4">
      <h2 className="text-lg font-bold">이어서 보기</h2>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.key}>
            <Link href={itemHref(item.kind, item.title)} className="block rounded-lg bg-surface p-2.5 text-sm hover:opacity-90">
              <span className="text-[11px] font-semibold text-accent">
                {item.kind === "contest" ? "공모전" : "외주 공고"}
                {item.stage !== "none" && ` · ${ITEM_STAGE_LABEL[item.stage]}`}
              </span>
              <span className="mt-0.5 block truncate font-medium">{item.title}</span>
              {item.memo && <span className="mt-0.5 block truncate text-xs text-muted">{item.memo}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
