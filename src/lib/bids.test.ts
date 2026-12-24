import assert from "node:assert/strict";
import { test } from "node:test";
import { formatWon, isSoftwareBid, kstToIso, latestOnly, toBidRow, workOf, type BidRow } from "./bids";
import { g2bDate, normalizeKey, parseResponse } from "./g2b/client";

const ok = (items: unknown, totalCount: unknown = 1) =>
  JSON.stringify({ response: { header: { resultCode: "00", resultMsg: "정상" }, body: { items, numOfRows: 10, pageNo: 1, totalCount } } });

test("응답: 배열, 한 건짜리 객체, item 으로 감싼 것, 빈 결과를 모두 읽는다", () => {
  assert.equal(parseResponse(ok([{ bidNtceNo: "1" }, { bidNtceNo: "2" }], "2")).items.length, 2);
  assert.equal(parseResponse(ok({ bidNtceNo: "1" })).items.length, 1);
  assert.equal(parseResponse(ok({ item: [{ bidNtceNo: "1" }] })).items.length, 1);
  assert.deepEqual(parseResponse(ok("", 0)), { items: [], total: 0 });
});

test("응답: 오류는 빈 결과로 넘기지 않고 알린다", () => {
  assert.throws(() => parseResponse("<r><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg></r>"), /NOT_REGISTERED/);
  assert.throws(() => parseResponse(JSON.stringify({ "nkoneps.ResponseError": { header: { resultCode: "07", resultMsg: "입력범위값 초과" } } })), /07 입력범위값 초과/);
  assert.throws(() => parseResponse("{}"), /오류/);
});

test("인증키는 인코딩·디코딩 어느 쪽이든 받는다", () => {
  assert.equal(normalizeKey(" ab%2Bc%3D%3D "), "ab+c==");
  assert.equal(normalizeKey("ab+c=="), "ab+c==");
});

test("날짜는 KST로 바꾼다", () => {
  assert.equal(g2bDate(new Date("2026-12-24T15:30:00Z")), "202612250030");
  assert.equal(kstToIso("2026-12-24 10:00:00"), "2026-12-24T01:00:00.000Z");
  assert.equal(kstToIso(""), null);
});

test("소프트웨어 공고만 고른다", () => {
  for (const t of ["시민 참여 플랫폼 구축 용역", "2027년 대표 누리집 개편", "AI 민원 챗봇 개발", "통합예약시스템 고도화 사업", "관광 모바일 앱 제작", "2027년 청소년 비행예방 스마트 AI CCTV 유지관리 용역", "RFID 음식물류폐기물 종량기 관리시스템 유지보수 용역"])
    assert.ok(isSoftwareBid({ bidNtceNm: t }), t);
  for (const t of ["청사 청소 용역", "폐기물 처리 용역", "냉난방시스템 세척 용역", "정밀안전진단 용역", "SWEET 페스티벌 대행", "2027년 전남소프트웨어미래채움센터 청소용역", "항공 AI 혁신허브 출범식 행사대행"])
    assert.ok(!isSoftwareBid({ bidNtceNm: t }), t);
  assert.ok(isSoftwareBid({ bidNtceNm: "차세대 사업", infoBizYn: "Y" }));
});

test("일 종류", () => {
  assert.equal(workOf("시민 참여 플랫폼 구축 및 운영 용역"), "build");
  assert.equal(workOf("시스템 구축사업 통합 유지보수 용역(2027)"), "maintain");
  assert.equal(workOf("홈페이지 고도화 및 유지관리 추진"), "build");
  assert.equal(workOf("정보시스템 운영 위탁"), "maintain");
  assert.equal(workOf("상용SW 제3자단가(유지관리)( 개발행위허가 업무지원시스템 Ver1.0)"), "maintain");
  assert.equal(workOf("차세대 시스템 구축 ISP 수립"), "plan");
});

test("행 변환: 배정예산이 없으면 추정가격, 담당자 정보는 버린다", () => {
  const row = toBidRow({
    bidNtceNo: "R26BK00000001", bidNtceOrd: "001", bidNtceNm: "AI 민원 챗봇 개발", asignBdgtAmt: "", presmptPrce: "45454545",
    bidClseDt: "2027-01-05 10:00:00", ntceInsttOfclNm: "홍길동", ntceInsttOfclTelNo: "02-000-0000",
  })!;
  assert.equal(row.ord, 1);
  assert.equal(row.budget, 45454545);
  assert.ok(row.topics.includes("AI·LLM"));
  assert.ok(!JSON.stringify(row).includes("홍길동"));
  assert.equal(toBidRow({ bidNtceNm: "번호 없음" }), null);
});

test("같은 공고는 최신 차수만, 이미 저장된 것보다 옛 차수는 무시", () => {
  const r = (id: string, ord: number) => ({ id, ord }) as BidRow;
  assert.deepEqual(latestOnly([r("a", 1), r("a", 0), r("b", 0)], new Map([["b", 2]])), [r("a", 1)]);
});

test("금액 표시", () => {
  assert.equal(formatWon(1_234_000_000), "12억 3,400만원");
  assert.equal(formatWon(45_454_545), "4,545만원");
  assert.equal(formatWon(100_000_000), "1억원");
  assert.equal(formatWon(null), "금액 미정");
});
