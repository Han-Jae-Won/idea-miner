import assert from "node:assert/strict";
import { test } from "node:test";
import { extractPains } from "./pains";

// 2026-12-24 실제 글에서 가져온 문장
const PAINS = [
  "속보 하나에 언론사 앱마다 알림이 따로 울리는 게 불편해서, 같은 사건끼리 묶어 알림을 한 번만 보내도록 만들었습니다.",
  "파충류를 직접 키우다 보니, 같은 개체를 사려고 해도 분양샵 288곳의 목록·가격·표기가 다 달라서 비교가 안 되는 게 계속 답답했습니다.",
  "프리랜서로 일하면 프로젝트 상태, 클라이언트 연락, 청구·입금 확인이 여기저기 흩어지는 게 제일 번거롭더라고요.",
];
const NOT_PAINS = [
  "써 보시고 불편한 점이나 추가됐으면 하는 기능 있으시면 편하게 댓글로 피드백 부탁드립니다!",
  "언어 전환과 업체 찾기에서 불편한 부분이 있을까요?",
  "소유 확인(DNS TXT, 확인 파일) 과정에서 불편했던 점",
  "서버 비용이 없어서 계속 무료로 유지하고 있고, 광고도 넣지 않았습니다.",
  "회원가입 없이 브라우저에서 바로 쓸 수 있게 만들었습니다.",
];
for (const s of PAINS) test(`고른다: ${s.slice(0, 30)}`, () => assert.deepEqual(extractPains(s), [s]));
for (const s of NOT_PAINS) test(`버린다: ${s.slice(0, 30)}`, () => assert.deepEqual(extractPains(s), []));

test("앞 문장을 가리키는 문장은 앞 문장과 함께 고른다", () => {
  assert.deepEqual(extractPains("사진만 찍어 두고 이름은 모른 채 앨범에 쌓아 두곤 했는데요. 그게 아쉬워서 직접 앱을 하나 만들어 봤습니다."), [
    "사진만 찍어 두고 이름은 모른 채 앨범에 쌓아 두곤 했는데요. 그게 아쉬워서 직접 앱을 하나 만들어 봤습니다.",
  ]);
});
test("본문이 없으면 빈 목록", () => assert.deepEqual(extractPains(null), []));
