"use client";

import Link from "next/link";
import { useState } from "react";
import { track, trackedStore } from "@/lib/activity-store";
import { dDayLabel } from "@/lib/contests";
import { kstToday } from "@/lib/format";
import { itemHref } from "@/lib/item-ref";
import { buildPlans, dueLabel, type Plan, type PlanSource } from "@/lib/prep-plan";
import { to } from "@/lib/routes";
import { HelpTip } from "./help-tip";
import { LINK, SMALL } from "./ui";

const FIRST = 3;

type Plans = { plans: Plan[]; undated: number; today: string };

/** 신청할 공고의 준비 일정. 저장된 것을 아직 읽기 전이면 null */
export function usePlans(starred: PlanSource[]): Plans | null {
  const tracked = trackedStore.useValue();
  if (tracked === null) return null;
  const now = new Date();
  const today = kstToday(now);
  return { ...buildPlans(starred, tracked, now, today), today };
}

const check = (plan: Plan, id: string, on: boolean) => {
  const done = plan.steps.filter((s) => s.done).map((s) => s.id);
  track(plan.item, { prep: on ? [...done, id] : done.filter((x) => x !== id) });
};

/** 오늘 할 일 카드의 아랫부분: 공고마다 지금 할 준비 하나씩. 펼치면 마감까지의 일정이 모두 나온다 */
export function PrepSchedule({ plans, undated, today }: Plans) {
  const [all, setAll] = useState(false);
  return (
    <div className="mt-4 border-t border-line pt-3">
      <h3 className="text-[15px] font-bold">
        신청 준비 일정 <HelpTip id="schedule" />
      </h3>
      {plans.length === 0 && undated === 0 && (
        <p className="mt-1 text-sm leading-relaxed text-muted">
          <Link href={to("contests")} className={LINK}>
            공모
          </Link>
          나{" "}
          <Link href={to("bids")} className={LINK}>
            외주
          </Link>
          에서 ‘☆ 관심’을 누르면, 마감일에서 거꾸로 나눈 할 일이 여기에 나와요.
        </p>
      )}
      <ul className="divide-y divide-line">
        {(all ? plans : plans.slice(0, FIRST)).map((p) => (
          <PlanRow key={p.key} plan={p} today={today} />
        ))}
      </ul>
      {plans.length > FIRST && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={`mt-1 ${SMALL}`}>
          {all ? "줄여 보기" : `${plans.length - FIRST}건 더 보기`}
        </button>
      )}
      {undated > 0 && <p className="mt-2 text-xs text-muted">마감일이 안 적힌 공고 {undated}건은 원래 공고에서 날짜를 확인하세요.</p>}
    </div>
  );
}

function PlanRow({ plan: p, today }: { plan: Plan; today: string }) {
  const { kind, id, title } = p.item;
  const urgent = p.next.due === today;
  const write = p.next.id === "form"; // 쓸 차례면 신청 글 프롬프트로 바로 보낸다
  return (
    <li className="py-1.5">
      <div className="flex items-center gap-2">
        <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3">
          <input
            key={p.next.id} // 끝내면 다음 단계의 빈 네모로 바뀐다
            type="checkbox"
            checked={false}
            onChange={() => check(p, p.next.id, true)}
            className="h-5 w-5 shrink-0 accent-accent-strong"
          />
          <span className="min-w-0">
            <span className="block text-[15px] leading-snug break-words">
              <span className={`mr-1.5 font-semibold ${urgent ? "text-red-700 dark:text-red-300" : "text-accent"}`}>{dueLabel(p.next.due ?? today, today)}</span>
              {p.next.label}
            </span>
            <span className="mt-0.5 line-clamp-1 text-xs text-muted">
              {dDayLabel(p.dDay)} · {title}
            </span>
          </span>
        </label>
        <Link
          href={write ? to("prompt", { [kind]: id, mode: "apply" }) : itemHref(kind, title)}
          prefetch={false}
          aria-label={`${title} ${write ? "신청 글 쓰기" : "열기"}`}
          className={`inline-flex min-h-11 shrink-0 items-center px-1 text-sm ${LINK}`}
        >
          {write ? "글 쓰기" : "열기"}
        </Link>
      </div>
      <details className="ml-8">
        <summary className="inline-flex min-h-10 cursor-pointer items-center text-xs text-muted">
          마감까지 일정 보기 ({p.steps.filter((s) => s.done).length}/{p.steps.length})
        </summary>
        <ul className="pb-1">
          {p.steps.map((s) => (
            <li key={s.id}>
              <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
                <input type="checkbox" checked={s.done} onChange={(e) => check(p, s.id, e.target.checked)} className="h-4.5 w-4.5 shrink-0 accent-accent-strong" />
                <span className={`min-w-0 flex-1 ${s.done ? "text-muted line-through" : ""}`}>{s.label}</span>
                {s.due && !s.done && <span className="shrink-0 text-xs text-muted">{dueLabel(s.due, today)}</span>}
              </label>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}
