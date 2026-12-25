/** 도움말 센터(/help)의 긴 설명. 화면을 고치면 여기도 함께 고친다. 기준 숫자는 계산하는 쪽의 상수를 그대로 쓴다 */
import { OPEN_DAYS_WITHOUT_CLOSE } from "./bids";
import { FEW_POSTS, INTERESTED, MIN_BIDS, PAIN_MARGIN, RECENT_MONTHS } from "./insights";
import { SCRIPTS, type ScriptId } from "./pami";

/** 설명은 파미의 말(pami.ts)을 그대로 쓰고, points 에는 알아 두면 좋은 것만 적는다 */
export type Guide = { id: ScriptId; title: string; href: string; points: string[] };
export type Term = { id: string; name: string; text: string };
export type Faq = { id: string; q: string; a: string; link?: { href: string; label: string } };

/** 처음 쓰는 사람이 따라 할 순서 */
export const STEPS: { title: string; text: string; href: string }[] = [
  { title: "주제를 뽑아요", text: "‘다시 뽑기’를 누르다가 마음에 들면 ‘노트에 담기’를 눌러요.", href: "/topics" },
  { title: "비슷한 글이 있는지 봐요", text: "아이디어를 열면 비슷한 걸 만든 사람의 글이 나와요.", href: "/ideas" },
  { title: "AI에게 물어봐요", text: "‘복사하기’를 누르고 ChatGPT 같은 AI에 붙여 넣어요.", href: "/prompt" },
];

export const GUIDES: Guide[] = [
  {
    id: "home",
    title: "홈",
    href: "/",
    points: [
      "저장한 공모전이 일주일 안에 끝나면 알려 줘요. 챙기고 싶은 공모전은 ☆ 저장을 눌러 두세요.",
      "새 공고는 오늘 올라온 것만 세요. 없으면 보이지 않아요.",
      "맨 위 검색칸은 다른 사람들이 만든 것을 소개한 글에서 찾아요.",
    ],
  },
  {
    id: "contests",
    title: "공모",
    href: "/contests",
    points: [
      "3일 안에 끝나면 빨간색, 일주일 안에 끝나면 주황색이에요.",
      "여러 사이트에 올라온 같은 공모전은 하나로 묶어요.",
      "신청 자격을 고르면 누구나 되는 공모전도 함께 나와요.",
      "‘링크 복사’를 누르면 원문 주소가 복사돼요. 붙여 넣어 다른 사람에게 보낼 수 있어요.",
      "‘AI에게 시킬 말’ 버튼은 개발·AI·창업 공모전에만 있어요.",
    ],
  },
  {
    id: "bids",
    title: "외주",
    href: "/bids",
    points: [
      "처음에는 새로 만드는 일만 보여요. 관리하거나 고치는 일은 위쪽 버튼으로 골라요.",
      `끝나는 날이 안 적힌 공고는 올라온 지 ${OPEN_DAYS_WITHOUT_CLOSE}일까지만 보여요.`,
      "신청하기 전에 금액과 마감일을 원래 공고에서 꼭 확인하세요.",
    ],
  },
  {
    id: "topics",
    title: "주제 뽑기",
    href: "/topics",
    points: [
      "이미 많이 만든 것은 뒤로 미뤄요.",
      "똑같은 서비스가 세상에 있는지는 알 수 없어요. ‘AI에게 시킬 말’로 한 번 더 확인하세요.",
    ],
  },
  {
    id: "ideas",
    title: "아이디어",
    href: "/ideas",
    points: ["같은 낱말이 들어간 글을 찾아요. 잘 안 나오면 다른 낱말로 바꿔 보세요.", "지운 아이디어는 되돌릴 수 없어요."],
  },
  {
    id: "prompt",
    title: "AI에게 시킬 말",
    href: "/prompt",
    points: [
      "무엇을 만들지 고민이면 ‘비슷한 서비스 찾기’, 만들 것을 정했으면 ‘만들 계획 짜기’를 골라요.",
      "빈 칸은 그냥 두어도 돼요. AI가 채워 줘요.",
      "AI에서 웹 검색을 켜면 답이 더 정확해요.",
    ],
  },
  {
    id: "insights",
    title: "노려볼 분야",
    href: "/insights",
    points: [
      "점수표의 칸은 인기, 빈자리, 불편, 외주, 공모전 다섯 가지예요.",
      "‘여러 기관이 똑같이 맡기는 일’은 기관 3곳 이상이 똑같이 필요로 한 것이에요.",
      "어디부터 볼지 정하는 참고용이에요. 꼭 성공한다는 뜻은 아니에요.",
    ],
  },
  {
    id: "pains",
    title: "불편 모음",
    href: "/pains",
    points: ["분야를 고르면 그 분야의 불편만 볼 수 있어요.", "컴퓨터가 낱말로 골라서 엉뚱한 문장이 섞일 수 있어요."],
  },
  {
    id: "articles",
    title: "글 찾기",
    href: "/articles",
    points: ["광고나 채용 글까지 보려면 ‘전체’를 누르세요.", "글을 저장할 때 떠오른 생각을 메모로 남길 수 있어요."],
  },
  {
    id: "trends",
    title: "흐름",
    href: "/trends",
    points: [
      "첫 그림의 왼쪽 위가 인기는 많은데 만든 사람이 적은 곳이에요. 점을 누르면 자세히 나와요.",
      `속이 빈 점은 글이 ${FEW_POSTS}개도 안 돼서 우연일 수 있어요.`,
      "맨 아래 표의 빈 칸은 아직 아무도 만들지 않은 조합이에요.",
    ],
  },
  {
    id: "news",
    title: "뉴스 실마리",
    href: "/news",
    points: ["풀 문제, 바뀌는 제도, 지원·모집, 열린 데이터로 나눠요.", "나머지 뉴스까지 보려면 ‘모든 뉴스’를 누르세요."],
  },
  {
    id: "saved",
    title: "저장함",
    href: "/saved",
    points: ["‘★ 저장됨’을 다시 누르면 빠져요.", "글은 글 화면 맨 아래에서 저장을 취소해요. 적어 둔 메모도 함께 지워져요."],
  },
];

export const TERMS: Term[] = [
  { id: "term-interest", name: "인기 점수", text: `사람들이 얼마나 많이 보는지예요. 0부터 100까지이고 50이 보통이에요. 같은 달에 올라온 글끼리 비교해요. ${INTERESTED}부터 파란 칸이 돼요.` },
  { id: "term-room", name: "빈자리", text: `최근 ${RECENT_MONTHS}개월 동안 올라온 글 수예요. 글이 적은 쪽 절반이면 파란 칸이 돼요.` },
  { id: "term-pain", name: "불편", text: `“불편해서 만들었다”고 적은 글이 100개 중 몇 개인지예요. 그런 글이 3개 이상이고 평균의 ${PAIN_MARGIN}배보다 많으면 파란 칸이 돼요.` },
  { id: "term-bid", name: "외주", text: `공공기관이 돈을 내고 새로 만들어 달라고 한 일이에요. ${MIN_BIDS}건부터 파란 칸이 돼요.` },
  { id: "term-contest", name: "공모전", text: "이 분야로 신청할 수 있는 개발·창업 공모전이 하나라도 있으면 파란 칸이 돼요." },
  { id: "term-share", name: "%p", text: "얼마나 늘고 줄었는지예요. 글 100개 중 10개였다가 13개가 되면 +3%p라고 적어요." },
  { id: "term-topic", name: "분야", text: "무엇에 관한 것인지예요. 예: 건강·운동, 금융·투자" },
  { id: "term-platform", name: "쓰는 곳", text: "어디에서 쓰는지예요. 예: 웹(인터넷 창), 안드로이드(휴대폰)" },
  { id: "term-project", name: "사이드프로젝트", text: "회사 일 말고 개인이 따로 만든 앱이나 웹사이트예요." },
  { id: "term-okky", name: "OKKY", text: "개발자들이 모이는 사이트예요. 자기가 만든 것을 소개하는 글을 여기서 가져와요." },
  { id: "term-g2b", name: "나라장터", text: "공공기관이 돈을 주고 일을 맡길 때 공고를 올리는 사이트예요." },
];

export const FAQS: Faq[] = [
  {
    id: "faq-pami",
    q: "파미가 그만 나왔으면 좋겠어요.",
    a: "‘그만 듣기’나 ‘알겠어요’를 누르면 그 화면에서는 다시 나오지 않아요. 모든 화면에서 끄려면 이 화면 위쪽의 ‘파미가 먼저 설명하기’를 끄세요. 제목 옆의 파미를 누르면 언제든 다시 나와요.",
  },
  {
    id: "faq-update",
    q: "새 글은 언제 들어오나요?",
    a: "하루에 한 번 저절로 들어와요. 글은 아침 7시, 외주 공고는 7시 30분, 뉴스는 8시쯤이에요. 공모전도 매일 들어와요.",
  },
  {
    id: "faq-count",
    q: "홈에 나온 외주 수와 외주 화면의 수가 달라요.",
    a: "홈은 모든 외주를 세고, 외주 화면은 처음에 새로 만드는 일만 보여 줘서 그래요.",
    link: { href: "/bids?work=all", label: "외주 모두 보기" },
  },
  {
    id: "faq-wrong",
    q: "분야가 엉뚱하게 붙은 글이 있어요.",
    a: "컴퓨터가 낱말만 보고 나눠서 틀릴 때가 있어요. 중요한 것은 글을 직접 열어 확인하세요.",
  },
  {
    id: "faq-nobody",
    q: "내용이 없는 글이 있어요.",
    a: "내용은 조금씩 나눠서 가져와요. 먼저 보고 싶으면 글 화면에서 ‘원문’을 누르세요.",
  },
  {
    id: "faq-tip",
    q: "? 표시는 뭔가요?",
    a: "짧은 설명이 나오는 표시예요. 컴퓨터에서는 마우스를 올리고, 휴대폰에서는 누르세요.",
  },
];

export type HelpHits = { guides: Guide[]; terms: Term[]; faqs: Faq[] };

/** 띄어 쓴 낱말이 모두 들어 있는 항목만 고른다. 빈 검색어면 전부 */
export function searchHelp(q: string): HelpHits {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (...texts: string[]) => {
    const all = texts.join(" ").toLowerCase();
    return words.every((w) => all.includes(w));
  };
  return {
    guides: GUIDES.filter((g) => hit(g.title, ...Object.values(SCRIPTS[g.id]).flat(), ...g.points)),
    terms: TERMS.filter((t) => hit(t.name, t.text)),
    faqs: FAQS.filter((f) => hit(f.q, f.a)),
  };
}
