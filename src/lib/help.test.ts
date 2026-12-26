import assert from "node:assert/strict";
import { test } from "node:test";
import { TIPS } from "./help";
import { RECENT_MONTHS } from "./insights";
import { SCRIPTS } from "./pami";
import { FAQS, GUIDES, TERMS, TUTORIAL, searchHelp } from "./help-guide";

test("풍선 도움말의 '자세히'는 도움말 센터에 있는 자리로만 이어진다", () => {
  const ids = [...GUIDES, ...TERMS, ...FAQS].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [key, tip] of Object.entries(TIPS)) assert.ok(tip.to === "" || ids.includes(tip.to), `${key} → ${tip.to}`);
});

test("파미의 말: 말풍선에 먼저 보이는 두 줄은 한 번에 읽히는 길이다", () => {
  for (const [id, s] of Object.entries(SCRIPTS)) {
    assert.ok(s.what.length <= 30, `${id}: ${s.what}`);
    assert.ok(s.result.length <= 50, `${id}: ${s.result}`);
  }
});

test("도움말 검색은 모든 낱말이 들어 있는 항목만 고른다", () => {
  assert.deepEqual(searchHelp("  "), { guides: GUIDES, terms: TERMS, faqs: FAQS });
  assert.deepEqual(searchHelp("나라장터  마감일").guides.map((g) => g.id), ["bids"]);
  assert.deepEqual(searchHelp("없는낱말임"), { guides: [], terms: [], faqs: [] });
});

test("화면 설명은 한곳(pami.ts)에서만 온다: 풍선 도움말과 도움말 센터가 같은 말을 쓴다", () => {
  for (const g of GUIDES) assert.equal(TIPS[g.id].text, SCRIPTS[g.id].what);
  for (const id of ["interest", "room", "pain", "bid", "contest"] as const) assert.ok(TERMS.find((t) => t.id === TIPS[id].to)?.text.startsWith(TIPS[id].text), id);
  assert.equal(RECENT_MONTHS, 3); // 빈자리 설명의 "석 달". 바꾸면 글도 고친다
});

test("따라 하기는 공모전에서 시작해 만든 것 적기로 끝난다", () => {
  assert.equal(TUTORIAL.steps[0].href, "/contests");
  assert.equal(TUTORIAL.steps.at(-1)?.href, "/works");
});
