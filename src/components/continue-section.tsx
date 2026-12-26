"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getRecentItems, getTodayItems, ITEM_STAGE_LABEL, loadTrackedItems } from "@/lib/activity-store";
import { LINK } from "./ui";

const subscribeNoop = () => () => {};

/**
 * 넷플릭스의 '이어서 보기'처럼 홈에서 오늘 할 일로 담은 공모전과
 * 최근 상태·메모를 남긴 공고를 모아 바로 이어서 연다.
 */
export function ContinueSection() {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  if (!mounted) return null;

  const all = loadTrackedItems();
  const todayItems = getTodayItems(all);
  const recentItems = getRecentItems(all, 4);

  if (todayItems.length === 0 && recentItems.length === 0) return null;

  return (
    <div className="mt-6 space-y-4">
      {todayItems.length > 0 && (
        <section aria-label="오늘 할 일" className="rounded-xl border border-line p-4">
          <h2 className="text-sm font-bold">오늘 할 일로 담은 공모전 ({todayItems.length})</h2>
          <ul className="mt-2 divide-y divide-line">
            {todayItems.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                <Link href={item.href} className={`shrink-0 text-xs ${LINK}`}>
                  열기 →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {recentItems.length > 0 && (
        <section aria-label="이어서 보기" className="rounded-xl border border-line p-4">
          <h2 className="text-sm font-bold">이어서 보기</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {recentItems.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="block rounded-lg bg-surface p-2.5 text-sm hover:opacity-90">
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
      )}
    </div>
  );
}
