import assert from "node:assert/strict";
import { test } from "node:test";
import { TOPICS } from "./classify";
import { SYSTEMS } from "./insights";
import { SUBJECTS, SYSTEM_LINES, type Way } from "./topic-parts";
import { PER_DRAW, josa, kstDay, lineOf, pickCombo, pickSubjects, pickSystem, type TopicPost } from "./topics";

const DAY = "2026-12-25";
const post = (id: number, title: string, over: Partial<TopicPost> = {}): TopicPost => ({ id, title, tags: [], pains: [], view_count: 0, ...over });
const subject = (id: string) => SUBJECTS.find((s) => s.id === id)!;
const about = (id: string, title: string) => subject(id).re.test(title);

test("재료: 소재 이름이 겹치지 않고, 모든 분야와 외주 시스템에 문장이 있다", () => {
  assert.equal(new Set(SUBJECTS.map((s) => s.id)).size, SUBJECTS.length);
  assert.deepEqual([...new Set(SUBJECTS.map((s) => s.topic))].sort(), Object.keys(TOPICS).sort());
  assert.deepEqual(Object.keys(SYSTEM_LINES).sort(), SYSTEMS.map((s) => s.name).sort());
});

test("재료: 방식마다 쓸 수 있는 문장이 남아 있다", () => {
  for (const s of SUBJECTS) {
    for (const way of Object.keys(s.ways) as Way[]) assert.ok((s.skip?.[way]?.length ?? 0) < s.outs.length, `${s.id} ${way}`);
  }
});

test("조사를 받침에 맞춘다", () => {
  assert.equal(josa("부모", "이", "가"), "부모가");
  assert.equal(josa("직장인", "이", "가"), "직장인이");
  assert.equal(lineOf(subject("shift"), "photo", 0), "벽에 붙은 근무표를 사진으로 찍으면 가족 달력에 쉬는 날만 넣어 주는 앱");
});

test("소재를 찾는 말이 엉뚱한 낱말에 걸리지 않는다", () => {
  assert.ok(!about("couple", "앱 업데이트 소식"));
  assert.ok(!about("fridge", "스마트플랜트 소개"));
  assert.ok(!about("parking", "4월 1주차 인기 글"));
  assert.ok(!about("workout", "머신러닝 스터디"));
  assert.ok(!about("school-notice", "아이디어 구합니다"));
  assert.ok(about("school-notice", "아이 준비물 앱"));
  assert.ok(about("parking", "주차 어디"));
});

test("같은 날 같은 번째는 늘 같고, 한 바퀴 도는 동안 소재가 겹치지 않는다", () => {
  const draw = (n: number) => pickSubjects({ day: DAY, n, topic: "", posts: [], count: PER_DRAW }).map((p) => p.subject.id);
  assert.deepEqual(draw(2), draw(2));
  const all = Array.from({ length: Math.floor(SUBJECTS.length / PER_DRAW) }, (_, i) => draw(i + 1)).flat();
  assert.equal(new Set(all).size, all.length);
});

test("분야를 고르면 그 분야 소재만 나오고, 다시 뽑으면 다른 문장이 나온다", () => {
  const draw = (n: number) => pickSubjects({ day: DAY, n, topic: "음식·요리", posts: [], count: PER_DRAW });
  assert.ok(draw(1).every((p) => p.subject.topic === "음식·요리"));
  assert.equal(new Set(draw(1).map((p) => p.subject.id)).size, draw(1).length);
  const lines = [1, 2, 3].flatMap((n) => draw(n).map((p) => pickCombo(p, new Map(), DAY, []).line));
  assert.equal(new Set(lines).size, lines.length);
});

test("이미 같은 방식으로 같은 일을 하는 글이 있으면 그 조합은 쓰지 않는다", () => {
  const posts = [post(1, "교대근무표 앱")];
  const bodies = new Map([[1, "근무표를 사진으로 찍으면 가족과 공유합니다"]]);
  for (let round = 0; round < 12; round++) {
    const c = pickCombo({ subject: subject("shift"), round, posts }, bodies, DAY, []);
    assert.ok(!(c.way === "photo" && c.out === 0));
    assert.ok(!subject("shift").skip?.[c.way]?.includes(c.out));
  }
});

test("외주 시스템은 문장이 있는 것만 돌아가며 쓴다", () => {
  assert.equal(pickSystem([{ name: "없는 시스템" }], DAY, 1), null);
  const systems = [{ name: "예약" }, { name: "민원 응대" }];
  assert.equal(new Set([1, 2, 3, 4].map((n) => pickSystem(systems, DAY, n)!.line)).size, 4);
});

test("한국 날짜로 바뀐다", () => {
  assert.equal(kstDay(new Date("2026-12-24T14:59:00Z")), "2026-12-24");
  assert.equal(kstDay(new Date("2026-12-24T15:00:00Z")), "2026-12-25");
});
