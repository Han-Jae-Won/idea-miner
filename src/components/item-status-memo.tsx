"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ITEM_STAGE_LABEL,
  ITEM_STAGE_ORDER,
  loadTrackedItems,
  saveTrackedItem,
  type ItemStage,
  type TrackedItem,
} from "@/lib/activity-store";

const subscribeNoop = () => () => {};

/**
 * 공모전·외주 공고 목록에서 바로 쓰는 상태·오늘 할 일·짧은 메모·결과/배운 점 바.
 * DB 변경 없이 브라우저 저장소(localStorage)로 즉시 동작하고, 홈 '이어서 보기'에 반영된다.
 */
export function ItemStatusMemo({
  kind,
  id,
  title,
  href,
}: {
  kind: "contest" | "bid";
  id: string | number;
  title: string;
  href: string;
}) {
  const key = `${kind}:${id}`;
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [local, setLocal] = useState<TrackedItem | null>(null);
  const [openMemo, setOpenMemo] = useState(false);

  const stored = mounted ? loadTrackedItems()[key] : undefined;
  const item: TrackedItem = local ??
    stored ?? {
      key,
      kind,
      title,
      href,
      stage: "none",
      memo: "",
      result: "",
      lesson: "",
      inToday: false,
      updatedAt: "",
    };

  const update = (patch: Partial<TrackedItem>) => {
    const next = { ...item, ...patch, title, href };
    saveTrackedItem(next);
    setLocal(next);
  };

  return (
    <div className="mb-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select
          aria-label={`${title} 상태`}
          value={item.stage}
          onChange={(e) => update({ stage: e.target.value as ItemStage })}
          className="min-h-8 rounded-lg border border-line-strong bg-background px-2 text-xs font-medium text-foreground"
        >
          {ITEM_STAGE_ORDER.map((s) => (
            <option key={s} value={s}>
              {ITEM_STAGE_LABEL[s]}
            </option>
          ))}
        </select>

        {kind === "contest" && (
          <button
            type="button"
            onClick={() => update({ inToday: !item.inToday })}
            className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium ${
              item.inToday
                ? "border-accent bg-accent-soft text-accent"
                : "border-line-strong text-muted hover:bg-surface hover:text-foreground"
            }`}
          >
            {item.inToday ? "✓ 오늘 할 일" : "+ 오늘 할 일"}
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpenMemo((v) => !v)}
          className="min-h-8 rounded-lg border border-line-strong px-2.5 text-xs font-medium text-muted hover:bg-surface hover:text-foreground"
        >
          {item.memo || item.result || item.lesson ? "메모 보기·수정" : "메모 남기기"}
        </button>
      </div>

      {openMemo && (
        <div className="space-y-2 rounded-xl border border-line bg-surface/50 p-3 text-xs">
          <input
            value={item.memo}
            onChange={(e) => update({ memo: e.target.value })}
            placeholder="짧은 메모 (예: 팀원 구하기, 발표 자료 준비)"
            aria-label="짧은 메모"
            className="w-full rounded-lg border border-line-strong bg-background px-2.5 py-2 text-xs"
          />
          {item.stage === "applied" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={item.result}
                onChange={(e) => update({ result: e.target.value })}
                placeholder="신청 결과 (예: 본선 진출, 탈락)"
                aria-label="신청 결과"
                className="w-full rounded-lg border border-line-strong bg-background px-2.5 py-2 text-xs"
              />
              <input
                value={item.lesson}
                onChange={(e) => update({ lesson: e.target.value })}
                placeholder="배운 점 (다음 신청에 쓸 통찰)"
                aria-label="배운 점"
                className="w-full rounded-lg border border-line-strong bg-background px-2.5 py-2 text-xs"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
