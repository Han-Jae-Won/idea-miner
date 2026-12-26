"use client";

import Link from "next/link";
import { trackedStore } from "@/lib/activity-store";
import { nextStep, type HomeFacts } from "@/lib/next-step";
import { Pami } from "./pami";
import { useTodos } from "./todo";

/** 홈에서 파미가 지금 가장 먼저 할 일 하나만 권한다. 말풍선 전체가 그 화면으로 가는 링크다 */
export function PamiNudge({ facts }: { facts: HomeFacts }) {
  const todos = useTodos();
  const tracked = trackedStore.useValue();
  const step = todos && tracked ? nextStep(facts, todos, tracked) : null;
  return (
    <div className="mt-3 flex min-h-18 items-end gap-3">
      <Pami size={60} />
      {step && (
        <Link href={step.href} aria-label={`파미의 추천: ${step.say} ${step.action}`} className="pami-in relative min-w-0 flex-1 rounded-2xl bg-accent-soft px-4 py-3 hover:opacity-90">
          <span aria-hidden className="absolute bottom-6 -left-1.5 h-3.5 w-3.5 rotate-45 bg-accent-soft" />
          <span className="relative block text-[15px] leading-snug font-semibold break-words">{step.say}</span>
          <span className="relative mt-1 block text-sm font-semibold text-accent">{step.action} →</span>
        </Link>
      )}
    </div>
  );
}
