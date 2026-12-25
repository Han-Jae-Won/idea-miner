import assert from "node:assert/strict";
import { test } from "node:test";
import { ASKS, buildPrompt, excerpt, onePerAuthor, serviceLink, toMode, type Ask, type PromptSource } from "./benchmark-prompt";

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

test("설계: 개요는 늘 맨 앞에 넣고, 고른 설계 항목만 이어 붙인다", () => {
  const p = buildPrompt(EMPTY, ["data", "benchmark"], "혼자 개발", "design");
  assert.match(p, /1\. \*\*서비스 개요/);
  assert.match(p, /2\. \*\*데이터 구조/);
  assert.doesNotMatch(p, /벤치마킹|\*\*화면\*\*|후보 3개|undefined/);
  assert.ok(p.includes("혼자 개발"));
});

test("설계: 만들 것이 정해지지 않은 분야·공고·공모전은 먼저 하나를 고르게 한다", () => {
  for (const kind of ["topic", "bid", "contest"] as const) assert.match(buildPrompt({ ...EMPTY, kind }, ["plan"], "", "design"), /후보 3개/);
});

test("벤치마킹 프롬프트에는 설계 항목이 섞이지 않는다", () => {
  const p = buildPrompt(EMPTY, Object.keys(ASKS) as Ask[]);
  assert.match(p, /3\. \*\*아이디어/);
  assert.doesNotMatch(p, /서비스 개요|기술 구성/);
});

test("주소의 mode 값은 아는 것만 받는다", () => {
  assert.deepEqual([toMode("design"), toMode("x"), toMode(null)], ["design", "research", "research"]);
});
