import assert from "node:assert/strict";
import { test } from "node:test";
import { ASKS, buildApplyPrompt, buildDesignPrompt, buildPrompt, excerpt, firstDraft, onePerAuthor, serviceLink, toMode, type Ask, type PromptSource } from "./benchmark-prompt";

const EMPTY: PromptSource = { kind: "idea", subject: "교대근무 달력", posts: [], pains: [], bids: [] };

test("고른 요청만 번호를 이어서 넣는다", () => {
  const p = buildPrompt(EMPTY, ["ideas", "benchmark"]);
  assert.match(p, /1\. \*\*기존 서비스 벤치마킹/);
  assert.match(p, /2\. \*\*아이디어/);
  assert.doesNotMatch(p, /\*\*차별점\*\*/);
});

test("자료나 조건이 없으면 그 제목도 넣지 않는다", () => {
  const p = buildPrompt(EMPTY, ["benchmark"], "  ");
  assert.doesNotMatch(p, /참고 자료|내 조건|undefined|null/);
});

test("모은 자료와 조건을 담는다", () => {
  const p = buildPrompt(
    {
      ...EMPTY,
      kind: "topic",
      subject: "음식·요리",
      stats: "최근 3개월 글 10개",
      posts: [{ title: "맛집 앱", date: "2026. 12. 19.", views: 5, okkyUrl: "https://okky.kr/articles/1", link: null, excerpt: "" }],
      pains: ["레시피가 흩어져 있어 불편했습니다"],
      bids: [{ title: "급식 앱 구축", org: null, budget: "4,500만원" }],
    },
    ["difference"],
    "혼자 개발",
  );
  for (const s of ["혼자 개발", "최근 3개월 글 10개", "링크: https://okky.kr/articles/1", "- 레시피가 흩어져", "- 급식 앱 구축 · 4,500만원", "나라장터"]) assert.ok(p.includes(s), s);
});

test("서비스 링크: 신청서·OKKY 링크는 건너뛰고 끝의 문장부호는 뗀다", () => {
  assert.equal(serviceLink("신청 https://forms.gle/abc 앱 (https://mohaman.kr/app)."), "https://mohaman.kr/app");
  assert.equal(serviceLink("https://okky.kr/articles/1"), null);
  assert.equal(serviceLink("여기 https://play.google.com/store/apps/details?id=a.b 입니다"), "https://play.google.com/store/apps/details?id=a.b");
  assert.equal(serviceLink("주소는 https://a.kr/입니다"), "https://a.kr/");
  assert.equal(serviceLink(null), null);
});

test("본문은 한 줄로 줄이고 길면 자른다", () => {
  assert.equal(excerpt("가나\n다라 https://a.kr 마바", 100), "가나 다라 마바");
  assert.equal(excerpt("가나다라", 2), "가나…");
});

test("글쓴이마다 하나만 남기고, 참고할 글을 쓴 사람의 글은 뺀다", () => {
  const posts = [1, 2, 1, null, 3, null].map((author_id, id) => ({ id, author_id }));
  assert.deepEqual(onePerAuthor(posts).map((p) => p.id), [0, 1, 3, 4, 5]);
  assert.deepEqual(onePerAuthor(posts, 2).map((p) => p.id), [0, 3, 4, 5]);
});

const BLANK = { topic: "", idea: "", requirements: "" };

test("설계: 주제, 아이디어, 상세 요구사항을 적은 순서대로 담고 고른 항목만 요청한다", () => {
  const p = buildDesignPrompt(EMPTY, ["requirements", "benchmark"], { topic: "교대근무 달력", idea: "가족이 함께 본다", requirements: "알림이 온다" }, "혼자 개발");
  const at = ["## 한 줄 주제\n교대근무 달력", "## 아이디어\n가족이 함께 본다", "## 상세 요구사항\n알림이 온다", "## 내 조건\n혼자 개발", "1. **주제와 아이디어**", "2. **상세 요구사항**", "모두 반영해"].map((x) => p.indexOf(x));
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.ok(at[0] > 0);
  assert.doesNotMatch(p, /벤치마킹|\*\*화면\*\*|## 내 아이디어|후보 3개|undefined/);
});

test("설계: 빈 칸은 제목도 넣지 않고, 다 비우면 원래 아이디어를 쓴다", () => {
  const p = buildDesignPrompt(EMPTY, ["plan"], BLANK);
  assert.match(p, /## 내 아이디어\n교대근무 달력/);
  assert.doesNotMatch(p, /## 한 줄 주제|## 아이디어|## 상세 요구사항|모두 반영해|undefined/);
});

test("설계: 분야·공고·공모전은 주제를 적지 않았을 때만 후보부터 고르게 한다", () => {
  for (const kind of ["topic", "bid", "contest"] as const) {
    assert.match(buildDesignPrompt({ ...EMPTY, kind }, ["plan"], BLANK), /후보 3개/);
    const decided = buildDesignPrompt({ ...EMPTY, kind }, ["plan"], { ...BLANK, topic: "급식 알림" });
    assert.doesNotMatch(decided, /후보 3개|하나 정하고/);
    assert.match(decided, /## 출발점이 된 /);
  }
});

test("설계 칸의 처음 값: 한 줄 아이디어는 주제에, 긴 아이디어는 아이디어에 넣는다", () => {
  assert.deepEqual(firstDraft(EMPTY), { ...BLANK, topic: "교대근무 달력" });
  assert.deepEqual(firstDraft({ ...EMPTY, subject: "가\n나" }), { ...BLANK, idea: "가\n나" });
  assert.deepEqual(firstDraft({ ...EMPTY, kind: "topic" }), BLANK);
});

test("벤치마킹 프롬프트에는 설계 항목이 섞이지 않는다", () => {
  const p = buildPrompt(EMPTY, Object.keys(ASKS) as Ask[]);
  assert.match(p, /3\. \*\*아이디어/);
  assert.doesNotMatch(p, /상세 요구사항|기술 구성/);
});

test("주소의 mode 값은 아는 것만 받는다", () => {
  assert.deepEqual([toMode("design"), toMode("x"), toMode(null)], ["design", "research", "research"]);
});

test("신청 글: 공고와 내 소개를 담고, 다른 사람이 만든 글은 넣지 않는다", () => {
  const src: PromptSource = {
    ...EMPTY,
    kind: "contest",
    subject: "공공데이터 공모전",
    facts: ["마감: 2027-01-05"],
    posts: [{ title: "남의 앱", date: "", views: 1, okkyUrl: "https://okky.kr/articles/1", link: null, excerpt: "" }],
    pains: ["버스가 늦어 불편했습니다"],
  };
  const p = buildApplyPrompt(src, ["draft", "criteria"], { work: "버스 알림 앱", intro: "1인 개발자" });
  for (const s of ["아래 공모전에 낼", "마감: 2027-01-05", "## 내가 낼 것\n버스 알림 앱", "## 내 소개\n1인 개발자", "- 버스가 늦어", "1. **심사에서 볼 점", "2. **신청 글 초안", "채울 것"]) assert.ok(p.includes(s), s);
  assert.doesNotMatch(p, /남의 앱|undefined|null/);
  assert.doesNotMatch(buildApplyPrompt(src, ["draft"], { work: "", intro: " " }), /## 내가 낼 것|## 내 소개/);
  assert.match(buildApplyPrompt({ ...src, kind: "bid" }, ["draft"], { work: "", intro: "" }), /맡은 일을 어떻게 해낼지/);
  assert.equal(toMode("apply"), "apply");
  assert.equal(toMode("constructor"), "research");
});
