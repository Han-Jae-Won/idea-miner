import assert from "node:assert/strict";
import { test } from "node:test";
import { TIPS } from "./help";
import { SCRIPTS } from "./pami";
import { FAQS, GUIDES, TERMS, searchHelp } from "./help-guide";

test("풍선 도움말의 '자세히'는 도움말 센터에 있는 자리로만 이어진다", () => {
  const ids = [...GUIDES, ...TERMS, ...FAQS].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [key, tip] of Object.entries(TIPS)) assert.ok(tip.to === "" || ids.includes(tip.to), `${key} → ${tip.to}`);
});

test("파미의 말: 화면마다 있고, 한 번에 읽기 쉬운 길이다", () => {
  for (const g of GUIDES) assert.ok(Object.hasOwn(SCRIPTS, g.id), g.id);
  for (const [id, lines] of Object.entries(SCRIPTS)) for (const l of lines) assert.ok(l.text.length <= 90, `${id}: ${l.text}`);
});

test("도움말 검색은 모든 낱말이 들어 있는 항목만 고른다", () => {
  assert.deepEqual(searchHelp("  "), { guides: GUIDES, terms: TERMS, faqs: FAQS });
  assert.deepEqual(searchHelp("나라장터  마감일").guides.map((g) => g.id), ["bids"]);
  assert.deepEqual(searchHelp("없는낱말임"), { guides: [], terms: [], faqs: [] });
});
