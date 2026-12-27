import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, kstDay } from "./collect-news";
import { parsePolicyNews } from "./korea/client";
import { applyKind, extractClues, plainText, toNewsRow, usDateToIso } from "./news";

const xml = (items: string, code = "0") => `<?xml version="1.0"?><response><header><resultCode>${code}</resultCode><resultMsg>NORMAL</resultMsg></header><body>${items}<totalCount>1</totalCount></body></response>`;
const ITEM = `<NewsItem><NewsItemId>148900001</NewsItemId><ContentsStatus>I</ContentsStatus><ApproveDate>12/24/2026 09:30:00</ApproveDate>
<Title><![CDATA[전세사기 막는다&hellip;임대인 정보 공개]]></Title><SubTitle1><![CDATA[내년 3월부터]]></SubTitle1><SubTitle2/><MinisterCode>국토교통부</MinisterCode>
<DataContents><![CDATA[<p>세입자가 임대인 정보를 확인하려면 주민센터를 직접 방문해야 했다.</p><p>내년 3월부터 임대차 신고 기준이 바뀌어 온라인으로 확인할 수 있다.</p>]]></DataContents>
<OriginalUrl>https://www.korea.kr/news/policyNewsView.do?newsId=148900001&amp;call_from=openData</OriginalUrl></NewsItem>`;

test("응답: CDATA, 빈 태그, 이스케이프된 주소를 읽는다", () => {
  const row = toNewsRow(parsePolicyNews(xml(ITEM))[0]);
  assert.equal(row?.title, "전세사기 막는다…임대인 정보 공개");
  assert.equal(row?.subtitle, "내년 3월부터");
  assert.equal(row?.org, "국토교통부");
  assert.equal(row?.url, "https://www.korea.kr/news/policyNewsView.do?newsId=148900001&call_from=openData");
  assert.equal(row?.published_at, "2026-12-24T00:30:00.000Z");
  assert.deepEqual(row?.clue_kinds, ["pain", "rule"]);
});

test("응답: 결과 없음은 빈 목록, 오류는 알린다", () => {
  assert.deepEqual(parsePolicyNews(xml("")), []);
  assert.deepEqual(parsePolicyNews(xml("", "03")), []);
  assert.throws(() => parsePolicyNews(xml("", "98")), /98 NORMAL/);
  assert.throws(() => parsePolicyNews("<r><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg></r>"), /NOT_REGISTERED/);
  assert.throws(() => parsePolicyNews("Forbidden"), /Forbidden/);
});

test("제목·링크·날짜가 없거나 삭제된 글은 버린다", () => {
  const it = parsePolicyNews(xml(ITEM))[0];
  assert.equal(toNewsRow({ ...it, OriginalUrl: "javascript:alert(1)" }), null);
  assert.equal(toNewsRow({ ...it, ApproveDate: "" }), null);
  assert.equal(toNewsRow({ ...it, ContentsStatus: "D" }), null);
});

test("본문: 태그를 지우고 문단은 줄로 나눈다", () => {
  assert.equal(plainText("<p>가 &amp; 나</p><style>p{}</style><div>다&nbsp;라<br/>마</div>"), "가 & 나\n다 라\n마");
  assert.equal(plainText("온도 < 30도 그리고 5 > 3"), "온도 < 30도 그리고 5 > 3");
});

test("실마리: 종류마다 한 문장, 기사 내용이 아닌 줄은 뺀다", () => {
  const clues = extractClues(
    [
      "문의: 보건복지부 불편신고센터(044-202-1234) 담당자에게 연락",
      "그동안 장애인은 병원을 예약할 때마다 전화로 일일이 확인해야 하는 불편을 겪었다. 정부는 이를 고치기로 했다.",
      "소상공인 스마트상점 지원사업 참여 신청은 다음 달 5일까지 누리집에서 받는다.",
      "전국 주차장 실시간 정보를 공공데이터로 개방해 누구나 쓸 수 있게 한다.",
      "키오스크 접근성 기준이 강화돼 모든 매장이 지켜야 한다.",
    ].join("\n"),
  );
  assert.deepEqual(clues.map((c) => c.kind), ["pain", "rule", "money", "data"]);
  assert.match(clues[0].text, /^그동안 장애인은 .*겪었다\.$/);
  for (const s of [
    "정부의 투자 확대로 성장률이 높아지면 이러한 부담을 완화할 수 있다고 평가했다.",
    "교육부는 의견을 모아 관련 법령 개정을 추진한 바 있다. 규칙 개정도 추진한 바 있다.",
    "신규 모집 예산 별도 공개, 503개 지원사업 신청 정보 제공",
  ])
    assert.deepEqual(extractClues(s), [], s);
  assert.deepEqual(extractClues("대통령은 오늘 현장을 찾아 관계자들을 격려하고 감사의 뜻을 전했다."), []);
});

test("날짜는 KST로 다룬다", () => {
  assert.equal(usDateToIso("2026-12-24"), null);
  assert.equal(kstDay(new Date("2026-12-24T15:30:00Z")), "20261225");
  assert.equal(addDays("20270101", -1), "20261231");
  assert.equal(addDays("20270227", 2), "20270301");
});

test("공모·외주와 닿는 소식만 고른다 (실제 제목)", () => {
  const kind = (title: string, subtitle = "") => applyKind({ title, subtitle });
  assert.equal(kind("지역경제 살리는 '마을기업' 육성…신규 기업에 5000만 원 지원", "이달 공모, 내년 3월 최종 지정"), "contest");
  assert.equal(kind("'모두의 AI' 정책 브랜드명·슬로건, 국민이 직접 만든다", "11월 6일까지 공모"), "contest");
  assert.equal(kind("내년 창업지원 예산 4조 6943억 원 '역대 최대'"), "contest");
  assert.equal(kind("담합 시정명령 10년 내 두 번 받으면 입찰참가 제한요청 대상"), "bid");
  assert.equal(kind("공정위, 설 앞두고 미지급 하도급대금 해결센터 전국 15곳 운영"), "bid");
  for (const [title, subtitle] of [
    ["내년 농식품 바우처 지원금 평균 25% 증액", "21일부터 접수"],
    ["최대 5만 수용 스포츠·공연 '돔구장' 만든다…후보지 공모", ""],
    ["'문화선도산단' 내년 4곳 추가 선정", "내년 2월 4일까지 공모"],
    ["햇빛소득마을 확산 앞장선 지방정부에 특별교부세 100억 원 지원", "1·2차 공모로 528개 마을 선정"],
    ["읍·면·동장 선발에 주민 직접 참여", "지방정부별 공모형·개방형 모집"],
    ["이 대통령 \"창업 사회로의 전환 필수적\"", ""],
    ["정보공개 비공개 기준 구체화", "감사·연구용역 등 사전공표 대상 확대"],
  ]) assert.equal(kind(title, subtitle), null, title);
});
