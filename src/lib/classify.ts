/**
 * 규칙(키워드) 기반 분류기. LLM 없이 제목·태그·본문의 단어로 판단한다.
 * 규칙을 바꾸면 CLASSIFIER_VERSION 을 올리고 `npm run classify` 로 전체를 다시 분류한다.
 */
export const CLASSIFIER_VERSION = 1;

export type Kind =
  | "project" // 직접 만든 서비스/앱 소개, 피드백·테스터 요청
  | "education" // 교육·부트캠프·강의·국비
  | "event" // 공모전·해커톤·지원사업·세미나·행사
  | "career" // 취업·이직·멘토링·상담
  | "community" // 스터디·팀원·모임
  | "outsourcing" // 외주·제작 대행
  | "survey" // 설문·인터뷰·사용성 테스트 참여 모집
  | "promo" // 이벤트·할인·도서·상품 광고
  | "other";

export const KIND_LABEL: Record<Kind, string> = {
  project: "사이드프로젝트",
  education: "교육·강의",
  event: "공모전·행사",
  career: "취업·커리어",
  community: "스터디·모임",
  outsourcing: "외주·제작",
  survey: "설문·조사",
  promo: "이벤트·광고",
  other: "기타",
};

type Rule = [RegExp, number];

const KIND_RULES: Record<Exclude<Kind, "other">, Rule[]> = {
  project: [
    [/만들었|만들어\s?봤|만들어\s?보았|만들고\s?있|개발했|개발하고\s?있|제작했|직접\s?(만든|개발|제작|운영)/, 4],
    [/사이드\s?프로젝트|1인\s?개발|개인\s?개발|토이\s?프로젝트|인디\s?개발/, 4],
    [/피드백\s?(부탁|요청|주세요|환영|좀)|써\s?보시고|사용해\s?보시고|의견\s?부탁/, 3],
    [/비공개\s?테스트|테스터\s?(\d+\s?명\s?)?모집|베타\s?테스터|맞테스트|클로즈드\s?베타|오픈\s?베타|14일\s?테스트/, 4],
    [/출시했|런칭했|오픈했|배포했|공개했|출시\s?소식|정식\s?(출시|배포|오픈)/, 3],
    [/확장\s?프로그램|크롬\s?확장|웹앱|앱을|서비스를|오픈소스|github\.com|플레이\s?스토어|앱\s?스토어|play\.google/, 1],
    [/소개합니다|소개해요|소개드립니다|\[(앱|서비스|프로젝트)\s?소개\]|업데이트|베타|얼리\s?액세스|개발기|공유해\s?봅니다|무료\s?(앱|서비스|도구|툴)|웹\s?서비스|앱\s?['‘"“]|운영\s?중인/, 2],
  ],
  education: [
    [/국비|K-?디지털|KDT|내일배움|훈련\s?(장려금|생)|부트\s?캠프|아카데미|사관학교/, 5],
    [/교육생|수강생|교육\s?(과정|모집|신청)|과정\s?모집|취업\s?(반|과정)|특강|강의|인강|클래스|수업|원데이/, 3],
    [/무료\s?교육|교육$|학원|과외|자격증|기사\s?실기/, 3],
  ],
  event: [
    [/공모전|해커톤|경진\s?대회|아이디어\s?대회|챌린지|컨테스트|대회/, 5],
    [/지원\s?사업|모집\s?공고|수요\s?기업|정부\s?지원|창업\s?지원|바우처/, 4],
    [/세미나|컨퍼런스|콘퍼런스|밋업|설명회|웨비나|포럼|행사|네트워킹\s?데이/, 3],
  ],
  career: [
    [/취업|이직|취준|커리어|자소서|자기\s?소개서|이력서|면접|포트폴리오\s?(첨삭|컨설팅)|직무\s?(프리뷰|설명)/, 3],
    [/멘토링|멘티|상담|채용|인턴/, 2],
  ],
  community: [
    [/스터디|팀원\s?모집|멤버\s?모집|함께\s?할|모임|오픈\s?채팅|단톡|커뮤니티\s?(모집|참여)/, 3],
  ],
  outsourcing: [
    [/제작\s?해\s?드립니다|개발\s?해\s?드립니다|만들어\s?드립니다|외주|의뢰|견적|홈페이지\s?제작|쇼핑몰\s?제작|대행/, 5],
  ],
  survey: [
    [/설문|인터뷰\s?(참여|대상)|사용성\s?테스트|리서치\s?참여|조사\s?참여|(의견|인식)\s?(조사|듣습니다)/, 4],
  ],
  promo: [
    [/이벤트|할인|쿠폰|프로모션|펀딩|신간|도서|증정|선착순|무료\s?체험|구매|공동\s?구매|리뷰/, 2],
  ],
};

/** 태그로 주는 가산점 */
const KIND_TAG_BONUS: Partial<Record<Kind, string[]>> = {
  project: ["사이드프로젝트", "1인개발", "비공개테스트", "피드백", "테스터모집", "웹앱", "개인프로젝트", "토이프로젝트", "인디개발", "앱출시"],
  education: ["부트캠프", "무료교육", "국비지원", "교육", "it교육", "국비지원코딩학원", "내일배움카드코딩학원", "강의"],
  event: ["공모전", "해커톤", "경진대회", "세미나", "창업지원", "지원사업"],
  career: ["취업", "취준생", "취업준비", "커리어", "이력서", "자기소개서", "면접", "이직", "멘토링", "채용"],
  community: ["스터디", "커뮤니티", "네트워킹"],
  survey: ["설문조사", "설문"],
  promo: ["이벤트", "프로모션", "도서"],
};

/** 무엇을 만들었나: 분야 */
export const TOPICS: Record<string, RegExp> = {
  "AI·LLM": /\bai\b|인공지능|llm|gpt|chatgpt|claude|gemini|에이전트|agent|생성형|mcp|프롬프트|딥러닝|머신러닝|rag\b/i,
  "개발도구": /개발자\s?도구|devtool|vscode|ide\b|cli\b|라이브러리|sdk|api\b|깃허브|github|코드\s?리뷰|배포|서버|모니터링|로그|디버깅|테스트\s?자동화|paas|오픈소스/i,
  "생산성·업무": /생산성|업무|할\s?일|todo|투두|메모|노트(?!북)|일정|캘린더|타이머|뽀모도로|습관|루틴|문서|pdf|ppt|엑셀|자동화|매크로|북마크|탭\s?정리/i,
  "학습·교육": /학습|공부|단어|영어|수학|시험|문제\s?풀이|퀴즈|강의\s?노트|타자\s?연습|코딩\s?테스트|알고리즘/i,
  "금융·투자": /주식|투자|코인|가상\s?자산|비트코인|가계부|자산|금융|재테크|환율|세금|세무|회계|정산|더치페이/i,
  "건강·운동": /건강|운동|헬스|다이어트|식단|칼로리|수면|명상|러닝|걷기|병원|복약|의료|멘탈|감정\s?기록/i,
  "여행·지도·위치": /여행|지도|위치|맛집|주차장|주차\s?(어디|공간|자리)|교통|지하철|버스|길\s?찾기|숙소|관광|동네|근처/i,
  "커뮤니티·SNS": /커뮤니티|sns|채팅|게시판|모임|소셜|익명|팔로우|피드(?!백)|친구/i,
  "커머스·쇼핑": /쇼핑|커머스|가격\s?비교|최저가|중고|마켓|캐시백|구매|판매|스토어|쿠폰/i,
  "게임": /게임|퍼즐|rpg|fps|보드\s?게임|unity|유니티|미니\s?게임/i,
  "미디어·콘텐츠": /영상|유튜브|음악|사진|이미지|웹툰|소설|만화|팟캐스트|ott|영화|카메라|필터|편집/i,
  "취업·커리어": /취업|이력서|면접|채용|이직|커리어|포트폴리오|자소서/i,
  "부동산·주거": /부동산|아파트|청약|전세|월세|매물|이사|인테리어/i,
  "육아·가족·반려": /육아|아기|부모|가족|반려|강아지|고양이|펫/i,
  "연애·관계": /연애|소개팅|커플|연인|데이트|결혼/i,
  "보안·개인정보": /보안|해킹|암호화|개인\s?정보|인증|비밀번호|취약점/i,
  "데이터·분석": /데이터|분석|대시보드|통계|차트|시각화|크롤링|스크래핑/i,
  "마케팅·비즈니스": /마케팅|seo|광고|브랜딩|랜딩\s?페이지|고객\s?관리|crm|창업|스타트업|사업자/i,
  "음식·요리": /음식|요리|레시피|식당|배달|카페|밀키트/i,
  "운세·심리테스트": /운세|사주|타로|mbti|심리\s?테스트|궁합|별자리/i,
};

/** 어디서 도나: 플랫폼 */
export const PLATFORMS: Record<string, RegExp> = {
  "안드로이드": /안드로이드|android|플레이\s?스토어|play\s?store|구글\s?플레이|비공개\s?테스트|맞테스트/i,
  iOS: /\bios\b|아이폰|iphone|ipad|앱\s?스토어|app\s?store|testflight|swift/i,
  "웹": /웹\s?(사이트|서비스|앱)|웹앱|사이트|브라우저|\bweb\b|홈페이지|https?:\/\/(?!play\.google|apps\.apple)/i,
  "크롬 확장": /크롬\s?확장|확장\s?프로그램|chrome\s?extension|익스텐션|웨일\s?확장/i,
  "데스크톱": /윈도우|windows|macos|맥\s?앱|mac\s?app|데스크톱|데스크탑|exe\b|설치형|트레이/i,
  "봇·메신저": /디스코드|discord|텔레그램|telegram|카카오톡\s?봇|챗봇|슬랙|slack|\bbot\b|봇(?![가-힣])/i,
  "개발 라이브러리·CLI": /라이브러리|패키지|npm|pip\b|cli\b|sdk|플러그인|vscode|intellij/i,
};

export type Classification = {
  kind: Kind;
  topics: string[];
  platforms: string[];
  classifier_version: number;
};

export function classify(input: { title: string; tags?: string[] | null; bodyText?: string | null }): Classification {
  const title = input.title ?? "";
  const tags = (input.tags ?? []).map((t) => t.toLowerCase());
  const body = (input.bodyText ?? "").slice(0, 3000);
  // 제목이 가장 믿을 만하므로 제목 점수 x2, 본문은 x1
  const scores = {} as Record<Kind, number>;
  for (const [kind, rules] of Object.entries(KIND_RULES) as [Kind, Rule[]][]) {
    let s = 0;
    for (const [re, w] of rules) {
      if (re.test(title)) s += w * 2;
      if (body && re.test(body)) s += w;
    }
    for (const t of KIND_TAG_BONUS[kind] ?? []) if (tags.includes(t)) s += 2;
    scores[kind] = s;
  }
  let kind: Kind = "other";
  let best = 2; // 이 점수를 넘어야 분류
  for (const [k, s] of Object.entries(scores) as [Kind, number][]) {
    if (s > best) {
      best = s;
      kind = k;
    }
  }

  const hay = `${title}\n${tags.join(" ")}\n${body}`;
  const titleAndTags = `${title}\n${tags.join(" ")}`;
  // 분야는 제목·태그 위주 (본문은 잡음이 많아서 본문만 맞으면 2번 이상 등장해야 인정)
  const topics = Object.entries(TOPICS)
    .filter(([, re]) => re.test(titleAndTags) || countMatches(body, re) >= 2)
    .map(([name]) => name);
  const platforms = Object.entries(PLATFORMS)
    .filter(([, re]) => re.test(hay))
    .map(([name]) => name);

  return { kind, topics, platforms, classifier_version: CLASSIFIER_VERSION };
}

function countMatches(text: string, re: RegExp): number {
  if (!text) return 0;
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  return text.match(g)?.length ?? 0;
}
