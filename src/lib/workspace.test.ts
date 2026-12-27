import assert from "node:assert/strict";
import { test } from "node:test";
import { boardCards, trackedOf, type Tracked } from "./activity-store";
import { itemHref } from "./item-ref";
import { bidTags, contestTags, shortTarget } from "./item-tags";
import { nextStep, type HomeFacts } from "./next-step";
import { addTodo, todosOf, toggleDone, webAddress } from "./workspace-store";

const item = (id: number, patch: object = {}): Tracked => {
  const t = trackedOf({}, { kind: "contest", id, title: `공모전 ${id}` });
  return { [t.key]: { ...t, ...patch } };
};

test("오늘 할 일: 예전에 담아 둔 공모전을 이어받고, 같은 것은 두 번 넣지 않는다", () => {
  const old = todosOf(null, { ...item(1, { inToday: true }), ...item(2) }, "2026-12-27");
  assert.deepEqual(old.map((t) => t.id), ["contest:1"]);
  assert.equal(addTodo(old, { id: "contest:1", text: "또" }).length, 1);
  assert.equal(addTodo(old, { text: "   " }).length, 1);
  assert.equal(addTodo(old, { text: " 발표 자료 " })[1].text, "발표 자료");
  assert.deepEqual(todosOf([], item(1, { inToday: true }), "2026-12-27"), []); // 비운 뒤에는 되살아나지 않는다
});

test("오늘 할 일: 끝낸 것은 그날까지만 보인다", () => {
  const done = toggleDone([{ id: "a", text: "a" }], "a", "2026-12-27");
  assert.equal(todosOf(done, {}, "2026-12-27").length, 1);
  assert.equal(todosOf(done, {}, "2026-12-28").length, 0);
  assert.equal(toggleDone(done, "a")[0].doneOn, undefined);
});

test("신청 현황판: 관심 표시한 공모전은 '관심' 칸에서 시작하고, 고른 상태가 있으면 그 칸에 한 번만 나온다", () => {
  const cards = boardCards({ ...item(1, { stage: "preparing", prep: ["form"] }), ...item(2), ...item(3, { stage: "applied", deadline: "2027-01-02" }) }, [
    { id: 1, title: "공모전 1", deadline: "2027-01-05" },
    { id: 4, title: "공모전 4", deadline: "2027-01-01" },
  ]);
  assert.deepEqual(cards.map((c) => [c.key, c.stage]), [["contest:4", "interest"], ["contest:3", "applied"], ["contest:1", "preparing"]]);
  assert.equal(cards[2].prepDone, 1);
});

test("외주 공고 링크는 관리 일과 지난 공고까지 찾는다", () => {
  const p = new URL(itemHref("bid", "(긴급) 유지보수"), "http://x").searchParams;
  assert.deepEqual([p.get("q"), p.get("work"), p.get("status")], ["(긴급) 유지보수", "all", "all"]);
});

test("파미가 권할 일: 내일까지 끝나는 신청 → 할 일 → 이번 주 마감 → 준비하던 것 → 새 공모전 → 아이디어 → 주제 뽑기", () => {
  const urgent = (d: number) => [{ id: 1, title: "공모전 1", d_day: d }];
  const facts: HomeFacts = { urgent: [], newContests: 0, idea: null };
  const todo = [{ id: "a", text: "할 일" }];
  assert.match(nextStep({ ...facts, urgent: urgent(0) }, todo, {}).say, /오늘 끝나요/);
  assert.match(nextStep({ ...facts, urgent: urgent(5) }, todo, {}).say, /할 일/);
  assert.match(nextStep({ ...facts, urgent: urgent(5) }, [{ ...todo[0], doneOn: "2026-12-27" }], {}).say, /D-5/);
  assert.match(nextStep({ ...facts, urgent: urgent(0) }, [], item(1, { stage: "applied" })).say, /주제/); // 이미 낸 것은 재촉하지 않는다
  assert.match(nextStep({ ...facts, urgent: urgent(0) }, [], item(1, { prep: ["submit"] })).say, /주제/);
  assert.match(nextStep({ ...facts, newContests: 3 }, [], item(2, { stage: "preparing" })).say, /공모전 2/);
  assert.match(nextStep({ ...facts, newContests: 3, idea: { id: 7, title: "달력" } }, [], {}).say, /3건/);
  assert.equal(nextStep({ ...facts, idea: { id: 7, title: "달력" } }, [], {}).href, "/prompt?idea=7&mode=design");
  assert.equal(nextStep(facts, [], {}).href, "/topics");
});

test("꼬리표: 중요한 조건만 짧게", () => {
  assert.deepEqual(["제한 없음", "대학생, 직장인/일반인", "대학생, 기타", "기타", null].map(shortTarget), ["누구나", "대학생 외 1", "대학생", "자격 확인 필요", null]);
  const c = contestTags({ d_day: 2, prize_total: null, prize_first: "50만원", target: "대학생", interests: ["dev_ai_startup", "video"] });
  assert.deepEqual(c.map((t) => t.text), ["D-2", "1등 50만원", "대학생", "개발·AI·창업"]);
  assert.equal(c[0].tone, "red");
  const now = new Date("2026-12-27T00:00:00Z");
  const b = { budget: 45_000_000, work: "build" as const, topics: ["게임"] };
  assert.deepEqual(bidTags({ ...b, close_at: "2026-12-26T00:00:00Z" }, now, true).map((t) => t.text), ["마감됨", "4,500만원", "새로 만들기", "게임"]);
  assert.deepEqual(bidTags({ ...b, close_at: "2026-12-28T16:00:00Z" }, now, false).map((t) => t.text), ["D-2", "4,500만원", "게임"]); // 한국은 29일
});

test("결과물 주소: https 를 빼고 적어도 되고, 열 수 없는 주소는 받지 않는다", () => {
  assert.equal(webAddress("my-app.vercel.app"), "https://my-app.vercel.app/");
  assert.equal(webAddress(" http://a.kr/x "), "http://a.kr/x");
  for (const bad of ["", "내 앱", "javascript:alert(1)", "hello"]) assert.equal(webAddress(bad), "", bad);
});
