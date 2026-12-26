import assert from "node:assert/strict";
import { test } from "node:test";
import { hrefMaker, likePattern, one, pageOf, pickKey } from "./search-params";

test("주소의 값을 읽는다", () => {
  assert.equal(one([" a ", "b"]), "a");
  assert.equal(one(undefined), "");
  assert.deepEqual(["3", "0", "x", undefined].map(pageOf), [3, 1, 1, 1]);
  assert.equal(pickKey("a", { a: 1 }, ""), "a");
  assert.equal(pickKey("toString", { a: 1 }, ""), "");
});

test("필터 링크: 빈 값과 기본값은 빼고, 조건을 바꾸면 첫 쪽으로 돌아간다", () => {
  const href = hrefMaker("/bids", { q: "앱", work: "build", saved: "" }, { work: "build" });
  assert.equal(href(), "/bids?q=%EC%95%B1");
  assert.equal(href({ q: "", work: "all" }), "/bids?work=all");
  assert.equal(href({ q: "", page: "2" }), "/bids?page=2");
  assert.equal(href({ q: "", page: "1" }), "/bids");
});

test("검색어의 괄호와 쉼표는 아무 글자 하나로 바꿔 제목 그대로 찾을 수 있다", () => {
  const pattern = likePattern("(긴급) 앱, 웹 개발");
  assert.equal(pattern, "_긴급_ 앱_ 웹 개발");
  assert.ok(new RegExp(pattern.replaceAll("_", ".")).test("2027 (긴급) 앱, 웹 개발 용역"));
  assert.doesNotMatch(likePattern('a%b"c\\d*'), /[%"\\*]/);
});
