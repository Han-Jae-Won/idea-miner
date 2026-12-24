import assert from "node:assert/strict";
import { test } from "node:test";
import { classify } from "./classify";

const platforms = (title: string, bodyText: string) => classify({ title, bodyText }).platforms;

test("앱 글에 링크가 있어도 웹으로 보지 않는다", () =>
  assert.deepEqual(platforms("[안드로이드] 운동 기록을 만들었습니다", "소개: https://example.com/setlog"), ["안드로이드"]));
test("다른 단서가 없고 자기 사이트 링크가 있으면 웹", () =>
  assert.deepEqual(platforms("가상 주민 100명이 첫 화면을 둘러보는 도구를 만들었어요", "https://example.kr/residents/"), ["웹"]));
test("깃허브 링크만으로는 웹이 아니다", () => assert.deepEqual(platforms("규칙 모음을 만들었습니다", "https://github.com/a/b"), []));
test("불편 문장은 사이드프로젝트 글에서만 뽑는다", () => {
  const bodyText = "매번 엑셀로 계산하는 게 번거로워서 직접 만들었습니다.";
  assert.deepEqual(classify({ title: "마진 계산기를 만들었습니다", bodyText }).pains, [bodyText]);
  assert.deepEqual(classify({ title: "[국비지원] 교육생 모집", bodyText }).pains, []);
});
