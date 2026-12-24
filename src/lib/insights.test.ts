import assert from "node:assert/strict";
import { test } from "node:test";
import type { MergedContest } from "./contests";
import { deadlines, isBuildContest, isOpenBid, repeatedSystems, supplyDemand, topicInsights, typicalPain, type Bid, type PainPost, type TrendRow } from "./insights";

const NOW = Date.parse("2026-12-24T10:00:00Z");

const trend = (topic: string, recent: number, base: number, interest: number, cnt = 30): TrendRow => ({
  topic, recent_cnt: recent, base_cnt: base, recent_total: 100, base_total: 100, interest, interest_cnt: cnt,
});
const bid = (id: string, title: string, over: Partial<Bid> = {}): Bid => ({
  id, title, agency: "조달청", demand_org: `기관${id}`, budget: 50_000_000, notice_at: "2026-12-23T00:00:00Z", close_at: "2026-12-30T00:00:00Z", url: "https://g2b.go.kr/1", topics: [], ...over,
});
const contest = (id: number, title: string, over: Partial<MergedContest> = {}): MergedContest => ({
  id, source: "linkareer", title, host: null, interests: ["dev_ai_startup"], target: null, start_date: null, end_date: "2026-12-31", url: "https://example.com",
  first_seen_at: "2026-12-01", d_day: 7, prize_first: null, prize_total: null, others: [], ...over,
});
const pain = (id: number, topics: string[]): PainPost => ({ id, title: "글", topics, pains: ["불편해서 만들었습니다"] });

test("다섯 신호를 따로 켜고, 켜진 수로 줄을 세운다", () => {
  const { topics, roomLimit } = topicInsights({
    trends: [trend("AI·LLM", 60, 40, 50), trend("금융·투자", 10, 10, 60), trend("게임", 30, 10, 48)],
    pains: [pain(1, ["금융·투자"]), pain(2, ["금융·투자"]), pain(3, ["금융·투자"]), pain(4, ["AI·LLM"])],
    bids: ["1", "2", "3"].map((id) => bid(id, "AI", { topics: ["AI·LLM"] })),
    contests: [contest(1, "제1회 AI 해커톤")],
  });
  assert.equal(roomLimit, 30);
  assert.deepEqual(topics.map((t) => [t.topic, t.score]), [["금융·투자", 3], ["AI·LLM", 2], ["게임", 1]]);
  assert.deepEqual(topics[0].on, { interest: true, room: true, pain: true, bid: false, contest: false });
  assert.deepEqual(topics[1].on, { interest: false, room: false, pain: false, bid: true, contest: true });
});

test("글이 너무 적으면 관심 신호를 켜지 않는다", () => {
  const { topics } = topicInsights({ trends: [trend("게임", 2, 1, 90, 3)], pains: [], bids: [], contests: [] });
  assert.equal(topics[0].on.interest, false);
  assert.equal(topics[0].interest, null);
});

test("데이터가 비어도 계산이 깨지지 않는다", () => {
  assert.deepEqual(topicInsights({ trends: [], pains: [], bids: [], contests: [] }), { topics: [], avgPainRate: 0, roomLimit: 0 });
  assert.deepEqual(supplyDemand([{ topic: "게임", posts: 0, bids: [] }]), [{ topic: "게임", supply: 0, demand: 0, gap: 0 }]);
});

test("글과 공고의 분야 구성을 각각 100으로 놓고 비교한다", () => {
  const rows = supplyDemand([
    { topic: "게임", posts: 30, bids: [] },
    { topic: "AI·LLM", posts: 10, bids: [bid("1", "a"), bid("2", "b")] },
  ]);
  assert.deepEqual(rows, [
    { topic: "AI·LLM", supply: 25, demand: 100, gap: 75 },
    { topic: "게임", supply: 75, demand: 0, gap: -75 },
  ]);
});

test("같은 기관의 재공고는 한 곳으로 세고, 세 곳 이상이 맡긴 시스템만 남긴다", () => {
  const bids = [
    bid("1", "GNI공유대학 성과관리시스템 구축 용역"),
    bid("2", "창신대학교 대학통합성과관리시스템 고도화"),
    bid("3", "재정지원사업 통합 성과관리시스템 구축", { budget: 90_000_000 }),
    bid("4", "(재공고) 재정지원사업 통합 성과관리시스템 구축", { demand_org: "기관3", budget: 90_000_000 }),
    bid("5", "청년취업사관학교 시스템 구축"),
    bid("6", "사전예약시스템 구축"),
  ];
  const found = repeatedSystems(bids);
  assert.deepEqual(found.map((s) => [s.name, s.orgs, s.budget]), [["성과 관리", 3, 90_000_000]]);
});

test("영상·이미지 공모전은 빼되 개발도 받는 공모전은 남긴다", () => {
  assert.equal(isBuildContest(contest(1, "AI 창업 해커톤")), true);
  assert.equal(isBuildContest(contest(2, "AI 영상 공모전", { interests: ["dev_ai_startup", "video"] })), false);
  assert.equal(isBuildContest(contest(3, "개발·영상 공모전", { interests: ["dev_ai_startup", "video"] })), true);
  assert.equal(isBuildContest(contest(4, "슬로건 공모전", { interests: ["naming_slogan"] })), false);
});

test("마감일이 없는 공고는 올라온 지 14일까지만 접수 중으로 본다", () => {
  assert.equal(isOpenBid({ close_at: null, notice_at: "2026-12-20T00:00:00Z" }, NOW), true);
  assert.equal(isOpenBid({ close_at: null, notice_at: "2026-12-01T00:00:00Z" }, NOW), false);
  assert.equal(isOpenBid({ close_at: "2026-12-24T09:00:00Z", notice_at: "2026-12-23T00:00:00Z" }, NOW), false);
});

test("마감 목록은 지난 것과 큰 공고를 빼고 빠른 순서로 섞는다", () => {
  const list = deadlines(
    [bid("1", "작은 공고"), bid("2", "큰 공고", { budget: 900_000_000 }), bid("3", "마감일 없음", { close_at: null })],
    [contest(1, "오늘 마감", { end_date: "2026-12-24" }), contest(2, "지난 공모전", { end_date: "2026-12-23" }), contest(3, "연말", { end_date: "2026-12-31" })],
    NOW,
  );
  assert.deepEqual(list.map((d) => d.title), ["오늘 마감", "작은 공고", "연말"]);
});

test("대표 불편은 제목이 그 분야인 글을 먼저 고른다", () => {
  const painPosts = [pain(1, ["연애·관계"]), { ...pain(2, ["연애·관계", "생산성·업무"]), title: "커플 일정 공유 앱을 만들었습니다" }];
  assert.equal(typicalPain({ topic: "연애·관계", painPosts })?.id, 2);
  assert.equal(typicalPain({ topic: "연애·관계", painPosts: [] }), undefined);
});
