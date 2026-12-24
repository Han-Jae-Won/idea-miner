import assert from "node:assert/strict";
import { test } from "node:test";
import { ideaTerms } from "./ideas";

const CASES: [string, string[]][] = [
  ["교대근무표를 가족과 공유하는 달력 위젯", ["교대근무표", "가족", "공유", "달력", "위젯"]],
  ["고양이 다이어리 앱", ["고양이", "다이어리"]],
  ["AI로 PDF를 요약해주는 서비스", ["ai", "pdf", "요약"]],
  ["냉장고 재료로 만드는 레시피", ["냉장고", "재료", "레시피"]],
  ["받은 파일을 폰에서 열기", ["파일"]],
  ["앱", []],
];
for (const [text, terms] of CASES) test(text, () => assert.deepEqual(ideaTerms(text), terms));
