import assert from "node:assert/strict";
import { test } from "node:test";
import { formatOnePageSummary, ratingScore, sortScheduleByDeadline } from "./local-store";
import { searchPromptPresets } from "./prompt-presets";

test("sortScheduleByDeadline orders earliest deadline first and puts empty deadlines last", () => {
  const sorted = sortScheduleByDeadline([
    { id: "1", deadline: "" },
    { id: "2", deadline: "2026-12-30" },
    { id: "3", deadline: "2026-12-27" },
    { id: "4", deadline: "2027-01-05" },
  ]);
  assert.deepEqual(
    sorted.map((x) => x.id),
    ["3", "2", "4", "1"],
  );
});

test("ratingScore computes total 3..9 from low/mid/high ratings", () => {
  assert.equal(ratingScore({ necessity: "low", contestFit: "low", ease: "low" }), 3);
  assert.equal(ratingScore({ necessity: "mid", contestFit: "mid", ease: "mid" }), 6);
  assert.equal(ratingScore({ necessity: "high", contestFit: "high", ease: "high" }), 9);
  assert.equal(ratingScore({ necessity: "high", contestFit: "mid", ease: "low" }), 6);
});

test("formatOnePageSummary fills title, body, and three summary fields", () => {
  const out = formatOnePageSummary("교대근무 달력", "가족과 근무표를 공유하는 앱", {
    problem: "일정 공유가 번거로움",
    solution: "사진 업로드 자동 변환",
    impact: "연락 실수 감소",
  });
  assert.match(out, /교대근무 달력/);
  assert.match(out, /가족과 근무표를 공유하는 앱/);
  assert.match(out, /일정 공유가 번거로움/);
  assert.match(out, /사진 업로드 자동 변환/);
  assert.match(out, /연락 실수 감소/);
});

test("searchPromptPresets matches title, category, summary, and body", () => {
  assert.ok(searchPromptPresets("요구사항").some((p) => p.id === "requirements"));
  assert.ok(searchPromptPresets("공모").some((p) => p.id === "contest-pitch"));
  assert.equal(searchPromptPresets("존재하지않는검색어xyz").length, 0);
});
