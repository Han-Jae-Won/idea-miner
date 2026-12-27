import assert from "node:assert/strict";
import { test } from "node:test";
import { hasBlank, PHRASE_KINDS, phraseKind, phraseName, sortPhrases } from "./phrases";

test("예전에 적어 둔 소개 문구는 자기소개로 이어 쓴다", () => {
  const list = [{ id: "b", name: "왜 만드나", text: "…", kind: "reason" as const }, { id: "a", name: "짧은 소개", text: "…" }];
  assert.equal(phraseKind(list[1]), "intro");
  assert.deepEqual(sortPhrases(list).map((x) => x.id), ["a", "b"]);
});

test("이름을 비우면 종류로 짓고, 이미 있으면 번호를 붙인다", () => {
  const list = [{ id: "a", name: "기획 이유", text: "…", kind: "reason" as const }];
  assert.equal(phraseName(list, "reason"), "기획 이유 2");
  assert.equal(phraseName(list, "intro"), "자기소개");
});

test("틀에는 채울 빈칸이 있고, 다 채우면 빈칸이 없다고 본다", () => {
  for (const k of Object.values(PHRASE_KINDS)) assert.ok(hasBlank(k.frame), k.label);
  assert.equal(hasBlank("생활 속 불편을 앱으로 풉니다."), false);
});
