import assert from "node:assert/strict";
import { test } from "node:test";
import { dDayLabel, daysLeft, mergeContests, type ContestRow } from "./contests";

let id = 0;
function row(source: string, title: string, end_date: string | null, extra: Partial<ContestRow> = {}): ContestRow {
  return {
    id: ++id, source, title, end_date, host: source === "wevity" ? null : "주최", interests: [], target: null, start_date: null,
    url: `https://example.com/${id}`, first_seen_at: "2026-12-22T00:00:00Z", d_day: 1, prize_first: null, prize_total: null, ...extra,
  };
}

// 2026-12-24 실제 데이터에서 중복으로 보이던 글
const DUPLICATES: [string, string, string, string, string, string][] = [
  ["linkareer", "대성 AI영상광고 공모전", "2027-01-17", "wevity", "대성 AI영상광고 공모전", "2027-01-18"],
  ["linkareer", "탄소공(Zero)감(減) 비법 공모", "2027-01-18", "wevity", "탄소공(Zero)감(減) 비법 공모", "2027-01-19"],
  ["linkareer", "[총상금 1,000만원] GenRank.com 개발·영상 공모전 2027", "2027-01-11", "linkareer", "GenRank.com 개발·영상 공모전 2027", "2027-01-11"],
  ["linkareer", "프뢰벨 창립 50주년 기념 가족사랑 공모전", "2027-01-03", "linkareer", "프뢰벨 가족사랑 공모전", "2027-01-03"],
  ["linkareer", "[VIVID] AI 영상 창작 공모전 RE:PLAY 2.5 (총상금 800만원)", "2027-01-11", "wevity", "VIVID RE:PLAY 2.5 AI 영상 창작 공모전", "2027-01-12"],
  ["linkareer", "2027년 혜안재단 제2기 미래장학생 모집", "2027-01-20", "wevity", "2027년 (재)혜안재단 제2기 미래장학생(Ⅱ)(대학생) 선발", "2027-01-20"],
  ["linkareer", "2027년 하반기 개관 예정 소사도서관 명칭 공모", "2026-12-30", "wevity", "(가칭)소사도서관 명칭 공모", "2026-12-31"],
  ["linkareer", "[사단법인 한국학교발명협회] 2027 제11회 ACO 아시아창의력올림피아드 참가자 모집 (말레이시아 쿠알라룸푸르)", "2027-01-10", "wevity", "(일정 및 내용 수정중) 2027 제11회 ACO 아시아창의력올림피아드 참가자 모집 (말레이시아 쿠알라룸푸르)", "2027-01-11"],
];
for (const [s1, t1, e1, s2, t2, e2] of DUPLICATES) {
  test(`묶는다: ${t2}`, () => assert.equal(mergeContests([row(s1, t1, e1), row(s2, t2, e2)]).length, 1));
}

const DIFFERENT: [string, string, string, string][] = [
  ["2027 국제청소년환경미디어콘테스트", "2027-02-26", "2027 YRE '청소년 환경 리포터' 한국 콘테스트", "2027-02-26"],
  ["지역전시 유통지원 유형1 모집", "2027-01-08", "지역전시 유통지원 유형2 모집", "2027-01-08"],
  ["비너티 서포터즈 8기 모집", "2026-12-28", "비너티 서포터즈 9기 모집", "2026-12-28"],
  ["대성 AI영상광고 공모전", "2027-01-17", "대성 AI영상광고 공모전", "2027-01-19"],
  ["[가나시] 마스코트 캐릭터 공모전", "2027-01-15", "[다라군] 마스코트 캐릭터 공모전", "2027-01-15"],
  ["AI 영상 공모전", "2027-01-17", "대성 AI영상광고 공모전", "2027-01-17"],
  ["소사도서관 명칭 공모", "2027-01-17", "소사도서관 명칭 공모", null as unknown as string],
];
for (const [t1, e1, t2, e2] of DIFFERENT) {
  test(`따로 둔다: ${t1} / ${t2} (${e2})`, () =>
    assert.equal(mergeContests([row("linkareer", t1, e1), row("wevity", t2, e2)]).length, 2));
}

test("위비티보다 다른 사이트의 마감일을 쓰고, 빈 칸은 서로 채운다", () => {
  const w = row("wevity", "대성 AI영상광고 공모전", "2027-01-18", { prize_first: "300만원", interests: ["video"], first_seen_at: "2026-12-21T00:00:00Z" });
  const l = row("linkareer", "대성 AI영상광고 공모전", "2027-01-17", { target: "제한 없음", interests: ["dev_ai_startup"] });
  const [m] = mergeContests([w, l]);
  assert.equal(m.id, l.id);
  assert.equal(m.end_date, "2027-01-17");
  assert.equal(m.prize_first, "300만원");
  assert.equal(m.target, "제한 없음");
  assert.equal(m.first_seen_at, "2026-12-21T00:00:00Z");
  assert.deepEqual(m.interests, ["dev_ai_startup", "video"]);
  assert.deepEqual(m.others.map((o) => o.id), [w.id]);
});

test("남은 날은 한국 날짜로 센다", () => {
  const now = new Date("2026-12-24T15:30:00Z"); // 한국은 25일 0시 30분
  assert.equal(daysLeft("2026-12-25", now), 0);
  assert.equal(daysLeft("2026-12-24", now), -1);
  assert.equal(daysLeft("2027-01-01", now), 7);
  assert.equal(daysLeft(null, now), null);
  assert.equal(dDayLabel(-1), "마감됨");
  assert.equal(dDayLabel(0), "오늘 마감");
});
