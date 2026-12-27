import assert from "node:assert/strict";
import { test } from "node:test";
import { PREP_STEPS, trackedOf, type Tracked } from "./activity-store";
import { buildPlans, dueLabel, planSteps, type PlanSource } from "./prep-plan";

const now = new Date("2026-12-28T01:00:00Z"); // 한국 12월 28일 오전 10시
const today = "2026-12-28";
const star = (id: number, deadline: string | null, others: number[] = []): PlanSource => ({ kind: "contest", ids: [id, ...others], title: `공모전 ${id}`, deadline });
const tracked = (kind: "contest" | "bid", id: string | number, patch: object): Tracked => {
  const t = trackedOf({}, { kind, id, title: `공고 ${id}`, deadline: "2027-01-04" });
  return { [t.key]: { ...t, ...patch } };
};

test("준비 일정: 마감에서 거꾸로 세고, 해가 바뀌어도 맞다", () => {
  assert.deepEqual(planSteps(PREP_STEPS.contest, [], "2027-01-15", today).map((s) => s.due), ["2027-01-01", "2027-01-05", "2027-01-11", "2027-01-13", "2027-01-14"]);
});

test("준비 일정: 이미 지난 날은 오늘로 당기고, 마감날에도 지난 날짜가 나오지 않는다", () => {
  assert.deepEqual(planSteps(PREP_STEPS.contest, ["rules"], "2027-01-01", today).map((s) => s.due), [today, today, today, "2026-12-30", "2026-12-31"]);
  assert.ok(planSteps(PREP_STEPS.bid, [], today, today).every((s) => s.due === today));
  assert.ok(planSteps(PREP_STEPS.bid, [], null, today).every((s) => s.due === null));
});

test("준비 단계: 뒤로 갈수록 마감에 가깝고 제출이 마지막이다", () => {
  for (const steps of Object.values(PREP_STEPS)) {
    assert.deepEqual([...steps].sort((a, b) => b.before - a.before), [...steps]);
    assert.equal(steps.at(-1)?.id, "submit");
  }
});

test("홈에 보일 일정: 먼저 할 것부터, 냈거나 지난 것은 빼고, 마감일이 없으면 수만 센다", () => {
  const all: Tracked = {
    ...tracked("contest", 2, { stage: "applied" }),
    ...tracked("contest", 3, { prep: ["submit"] }),
    ...tracked("bid", "R26-1", { stage: "preparing", prep: ["rules"] }),
    ...tracked("bid", "R26-2", { stage: "none" }),
  };
  const { plans, undated } = buildPlans([star(1, "2027-01-30"), star(2, "2027-01-04"), star(3, "2027-01-04"), star(4, "2026-12-27"), star(5, null)], all, now, today);
  assert.deepEqual(plans.map((p) => [p.key, p.next.id, p.next.due]), [["bid:R26-1", "register", "2026-12-29"], ["contest:1", "rules", "2027-01-16"]]);
  assert.equal(undated, 1);
});

test("여러 사이트에 올라온 같은 공모전은 한 번만 나오고, 준비한 것을 이어 쓴다", () => {
  const { plans } = buildPlans([star(1, "2027-01-04", [9])], tracked("contest", 9, { stage: "preparing", prep: ["rules"] }), now, today);
  assert.deepEqual(plans.map((p) => [p.key, p.next.id]), [["contest:9", "form"]]);
});

test("날짜 이름", () => {
  assert.deepEqual(["2026-12-27", today, "2026-12-29", "2027-01-03"].map((d) => dueLabel(d, today)), ["오늘까지", "오늘까지", "내일까지", "1월 3일까지"]);
});
