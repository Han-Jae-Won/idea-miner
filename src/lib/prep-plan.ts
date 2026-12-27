import { PREP_STEPS, type ItemRef, type PrepStep, type Tracked } from "./activity-store";
import { daysLeft } from "./contests";
import { itemKey, type ItemKind } from "./item-ref";

/** 마감일에서 거꾸로 나눈 신청 준비 일정 */
export type PlannedStep = PrepStep & { due: string | null; done: boolean };

const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

/** 단계마다 언제까지 할지. 마감에서 거꾸로 센 날이 이미 지났으면 오늘로 당긴다. 마감일을 모르면 날짜는 비운다 */
export function planSteps(steps: readonly PrepStep[], done: string[], deadline: string | null, today: string): PlannedStep[] {
  return steps.map((s) => {
    const ideal = deadline && addDays(deadline, -s.before);
    return { ...s, due: ideal && ideal < today ? today : ideal, done: done.includes(s.id) };
  });
}

/** "오늘까지", "내일까지", "1월 3일까지" */
export function dueLabel(due: string, today: string): string {
  if (due <= today) return "오늘까지";
  if (due === addDays(today, 1)) return "내일까지";
  const [, m, d] = due.split("-").map(Number);
  return `${m}월 ${d}일까지`;
}

/** ☆ 관심을 누른 공고. 같은 공모전이 여러 사이트에 있으면 ids 가 여러 개다 */
export type PlanSource = { kind: ItemKind; ids: (string | number)[]; title: string; deadline: string | null };
export type Plan = { key: string; item: ItemRef; dDay: number; steps: PlannedStep[]; next: PlannedStep };

/**
 * ☆ 관심을 눌렀거나 관심·준비 중으로 둔 공고의 준비 일정. 이미 냈거나 마감이 지난 것은 빼고, 먼저 할 것부터.
 * 마감일이 없으면 날짜를 나눌 수 없어 undated 에 수만 센다.
 */
export function buildPlans(starred: PlanSource[], tracked: Tracked, now: Date, today: string): { plans: Plan[]; undated: number } {
  const seen = new Set<string>();
  const items: ItemRef[] = starred.map((s) => {
    const keys = s.ids.map((id) => itemKey(s.kind, id));
    keys.forEach((k) => seen.add(k));
    const used = keys.findIndex((k) => tracked[k]); // 준비한 것을 적어 둔 글이 있으면 그것을 이어 쓴다
    return { kind: s.kind, id: s.ids[Math.max(0, used)], title: s.title, deadline: s.deadline };
  });
  for (const t of Object.values(tracked)) {
    if (seen.has(t.key) || (t.stage !== "interest" && t.stage !== "preparing")) continue;
    items.push({ kind: t.kind, id: t.key.slice(t.kind.length + 1), title: t.title, deadline: t.deadline ?? null });
  }

  const plans: Plan[] = [];
  let undated = 0;
  for (const item of items) {
    const key = itemKey(item.kind, item.id);
    const saved = tracked[key];
    const done = saved?.prep ?? [];
    if (saved?.stage === "applied" || done.includes("submit")) continue;
    const dDay = daysLeft(item.deadline ?? null, now);
    if (dDay === null) {
      undated++;
      continue;
    }
    if (dDay < 0) continue;
    const steps = planSteps(PREP_STEPS[item.kind], done, item.deadline ?? null, today);
    const next = steps.find((s) => !s.done);
    if (next) plans.push({ key, item, dDay, steps, next });
  }
  plans.sort((a, b) => (a.next.due ?? "").localeCompare(b.next.due ?? "") || a.dDay - b.dDay);
  return { plans, undated };
}
