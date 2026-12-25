/** 도움말 센터(/help)의 긴 설명. 화면을 고치면 여기도 함께 고친다. 기준 숫자는 계산하는 쪽의 상수를 그대로 쓴다 */
import { OPEN_DAYS_WITHOUT_CLOSE } from "./bids";
import { FEW_POSTS, INTERESTED, MIN_BIDS, PAIN_MARGIN, RECENT_MONTHS } from "./insights";
import { PER_DRAW } from "./topics";

export type Guide = { id: string; title: string; href: string; lead: string; points: string[] };
export type Term = { id: string; name: string; text: string };
export type Faq = { id: string; q: string; a: string; link?: { href: string; label: string } };

/** 처음 쓰는 사람이 따라 할 순서 */
export const STEPS: { title: string; text: string; href: string }[] = [
  { title: "노려볼 분야에서 방향 잡기", text: "신호가 많이 켜진 분야를 하나 고릅니다.", href: "/insights" },
  { title: "주제 뽑기로 한 줄 주제 얻기", text: "마음에 드는 주제가 나오면 ‘노트에 담기’를 누릅니다.", href: "/topics" },
  { title: "아이디어에서 비슷한 글 확인하기", text: "이미 만든 사람이 있는지, 어떻게 만들었는지 봅니다.", href: "/ideas" },
  { title: "AI에게 시킬 말 만들기", text: "복사해서 쓰는 AI에 붙여 넣으면 조사나 설계를 맡길 수 있습니다.", href: "/prompt" },
];

export const GUIDES: Guide[] = [
  {
    id: "home",
    title: "홈",
    href: "/",
    lead: "오늘 챙길 일과 자주 쓰는 화면을 모은 첫 화면입니다.",
    points: [
      "마감 임박 공모는 저장함에 넣은 공모전 중 7일 안에 마감되는 것만 나옵니다. 챙기고 싶은 공모전은 먼저 저장하세요.",
      "새 공고는 오늘 0시(한국 시간) 이후 올라온 건수입니다. 새 것이 없으면 이 칸은 보이지 않습니다.",
      "진행 중 제작은 가장 최근에 적은 아이디어입니다.",
      "맨 위 검색칸은 글 찾기의 사이드프로젝트 글에서 찾습니다.",
    ],
  },
  {
    id: "contests",
    title: "공모",
    href: "/contests",
    lead: "공모전 사이트 여러 곳에서 모은, 지금 접수 중인 공모전입니다.",
    points: [
      "여러 사이트에 올라온 같은 공모전은 한 건으로 묶고, 다른 사이트 링크는 ‘같은 공모전’ 옆에 붙입니다.",
      "마감까지 3일 이하는 빨간색, 7일 이하는 주황색으로 보입니다.",
      "자격요건을 고르면 자격 제한이 없는 공모전도 함께 나옵니다.",
      "AI 프롬프트 버튼은 개발·AI·창업 공모전에만 있습니다.",
    ],
  },
  {
    id: "bids",
    title: "외주",
    href: "/bids",
    lead: "조달청 나라장터에 올라온 소프트웨어 용역 공고입니다.",
    points: [
      "처음에는 접수 중인 구축·개발 공고만 보입니다. 운영·유지보수나 지난 공고는 위쪽 칩과 접수 상태에서 바꿉니다.",
      `마감일이 적히지 않은 공고는 올라온 지 ${OPEN_DAYS_WITHOUT_CLOSE}일까지 접수 중으로 봅니다.`,
      "제목을 누르면 공고 원문이 열립니다. 지원하기 전에 금액과 마감은 원문에서 확인하세요.",
    ],
  },
  {
    id: "topics",
    title: "주제 뽑기",
    href: "/topics",
    lead: `한 번에 주제 ${PER_DRAW}개를 보여 줍니다. ‘다시 뽑기’를 누르면 새 주제가 나옵니다.`,
    points: [
      "준비해 둔 소재와 방식을 이어 붙여 만들고, 모인 글이 이미 많이 쓰는 조합은 뒤로 미룹니다. AI가 쓰는 글이 아닙니다.",
      "분야를 고르지 않으면 외주 공고에서 되풀이되는 시스템이 하나 섞일 수 있습니다.",
      "OKKY 글하고만 견주므로, 시중에 같은 서비스가 있는지는 AI 프롬프트로 따로 확인하세요.",
    ],
  },
  {
    id: "ideas",
    title: "아이디어",
    href: "/ideas",
    lead: "떠오른 생각을 적어 두면, 이미 올라온 비슷한 글을 찾아 줍니다.",
    points: [
      "적은 낱말이 겹치는 글을 찾습니다. 다른 말로 쓴 글은 빠질 수 있으니 비슷한 낱말로도 고쳐 적어 보세요.",
      "아이디어를 열면 벤치마킹 프롬프트와 설계 프롬프트를 바로 만들 수 있습니다.",
      "지운 아이디어는 되돌릴 수 없습니다.",
    ],
  },
  {
    id: "prompt",
    title: "AI에게 시킬 말",
    href: "/prompt",
    lead: "AI에 붙여 넣을 요청 글을 만듭니다. 모아 둔 비슷한 글과 불편 문장, 외주 공고를 근거 자료로 함께 넣습니다.",
    points: [
      "벤치마킹·아이디어는 무엇을 만들지 찾을 때, 서비스 설계는 정한 것을 어떻게 만들지 짤 때 고릅니다.",
      "‘프롬프트 복사’를 누른 뒤 ChatGPT, Claude, Gemini 등의 대화창에 붙여 넣으세요. 웹 검색을 켜면 더 정확합니다.",
      "서비스 설계의 빈 칸은 AI가 채우도록 요청하므로, 아는 만큼만 적어도 됩니다.",
    ],
  },
  {
    id: "insights",
    title: "노려볼 분야",
    href: "/insights",
    lead: "글, 불편, 외주 공고, 공모전을 분야별로 견주어 살펴볼 만한 분야를 고릅니다.",
    points: [
      "분야마다 관심, 여유, 불편, 외주, 공모전 다섯 신호가 있고, 색이 칠해진 칸이 켜진 신호입니다. 뜻은 아래 낱말 풀이에 있습니다.",
      "만드는 쪽과 맡기는 쪽은 사이드프로젝트 글과 공공 공고가 쏠린 분야를 비교합니다.",
      "되풀이되는 시스템은 기관 3곳 이상이 따로 맡긴 시스템입니다.",
      "신호는 살펴볼 순서를 정하는 참고 자료입니다. 켜졌다고 성공한다는 뜻은 아닙니다.",
    ],
  },
  {
    id: "pains",
    title: "불편 모음",
    href: "/pains",
    lead: "사이드프로젝트를 만든 사람이 불편했다고 적은 문장만 모았습니다.",
    points: ["분야를 고르면 그 분야의 불편만 보고, 바로 AI 프롬프트를 만들 수 있습니다.", "단어로 골라서 엉뚱한 문장이 섞이거나 빠질 수 있습니다."],
  },
  {
    id: "articles",
    title: "글 찾기",
    href: "/articles",
    lead: "OKKY 홍보 게시판의 글을 제목과 본문으로 검색합니다.",
    points: [
      "처음에는 사이드프로젝트 글만 보입니다. 광고나 채용 글까지 보려면 ‘전체’를 누르세요.",
      "분야, 플랫폼, 태그를 함께 고르면 모두 맞는 글만 나옵니다.",
      "글을 열어 저장할 때 메모를 함께 적어 둘 수 있습니다.",
    ],
  },
  {
    id: "trends",
    title: "흐름",
    href: "/trends",
    lead: "분야별로 글이 얼마나 늘고 줄었는지, 어디가 비어 있는지 봅니다.",
    points: [
      "발굴 차트의 왼쪽 위는 관심은 높은데 최근 글이 적은 구역입니다. 점을 누르면 자세한 숫자가 나옵니다.",
      `속이 빈 점은 관심도를 계산한 글이 ${FEW_POSTS}개 미만이라 우연일 수 있습니다.`,
      "분야 × 플랫폼 표의 빈 칸은 아직 글이 없는 조합입니다.",
    ],
  },
  {
    id: "news",
    title: "뉴스 실마리",
    href: "/news",
    lead: "대한민국 정책브리핑의 정책뉴스에서 아이디어가 될 문장을 골랐습니다.",
    points: [
      "실마리는 풀 문제, 바뀌는 제도, 지원·모집, 열린 데이터 네 가지입니다.",
      "처음에는 실마리가 있는 뉴스만 보입니다. 나머지까지 보려면 ‘모든 뉴스’를 누르세요.",
    ],
  },
  {
    id: "saved",
    title: "저장함",
    href: "/saved",
    lead: "☆ 저장을 누른 글, 외주 공고, 공모전, 뉴스가 종류별로 모입니다.",
    points: ["외주, 공모전, 뉴스는 ‘★ 저장됨’을 다시 누르면 저장이 취소됩니다.", "글은 글 화면 맨 아래의 ‘저장 취소’로 지우며, 적어 둔 메모도 함께 지워집니다."],
  },
];

export const TERMS: Term[] = [
  { id: "term-interest", name: "관심도", text: `같은 달에 올라온 글끼리 조회수를 견준 순위의 평균입니다. 0~100이고 50이 보통입니다. ${INTERESTED} 이상이면 관심 신호가 켜집니다.` },
  { id: "term-room", name: "여유", text: `최근 ${RECENT_MONTHS}개월에 올라온 글 수입니다. 분야들의 중간값 이하이면 켜집니다. 만드는 사람이 적다는 뜻입니다.` },
  { id: "term-pain", name: "불편", text: `불편해서 만들었다고 적은 글의 비율입니다. 그런 글이 3개 이상이고 비율이 전체 평균의 ${PAIN_MARGIN}배를 넘으면 켜집니다.` },
  { id: "term-bid", name: "외주 신호", text: `접수 중인 나라장터 구축·개발 공고가 ${MIN_BIDS}건 이상이면 켜집니다.` },
  { id: "term-contest", name: "공모전 신호", text: "접수 중인 개발·창업 공모전 중 제목이 그 분야인 것이 있으면 켜집니다." },
  { id: "term-share", name: "비중과 %p", text: "비중은 전체 글 100개 중 그 분야가 몇 개인지입니다. %p는 두 비중의 차이로, 10%에서 13%가 되면 +3%p입니다." },
  { id: "term-kind", name: "종류", text: "글이 사이드프로젝트인지, 교육·채용·광고 같은 다른 글인지 나눈 것입니다." },
  { id: "term-topic", name: "분야", text: "AI·LLM, 생산성·업무처럼 무엇에 관한 것인지 나눈 것입니다. 한 건이 여러 분야에 들 수 있습니다." },
  { id: "term-platform", name: "플랫폼", text: "웹, 안드로이드, 크롬 확장처럼 어디서 쓰는 서비스인지 나눈 것입니다." },
  { id: "term-prompt", name: "프롬프트", text: "AI에게 시킬 말입니다. 화면의 ‘AI 프롬프트’ 버튼은 AI에게 시킬 말 화면을 엽니다." },
  { id: "term-benchmark", name: "벤치마킹", text: "이미 나와 있는 비슷한 서비스를 조사해 견주는 일입니다." },
];

export const FAQS: Faq[] = [
  {
    id: "faq-update",
    q: "자료는 언제 새로 들어오나요?",
    a: "하루에 한 번 자동으로 가져옵니다. 한국 시간으로 OKKY 글은 아침 7시, 외주 공고는 7시 30분, 정책뉴스는 8시 무렵입니다. 공모전도 매일 새로 모읍니다. 목록 맨 아래에서 마지막으로 수집한 때를 볼 수 있습니다.",
  },
  {
    id: "faq-count",
    q: "홈의 새 외주 건수와 외주 목록의 건수가 왜 다른가요?",
    a: "홈은 운영·유지보수까지 모든 종류를 세고, 외주 화면은 처음에 구축·개발만 보여 주기 때문입니다. 외주 화면에서 ‘전체’를 누르면 모두 볼 수 있습니다.",
    link: { href: "/bids?work=all", label: "외주 전체 보기" },
  },
  {
    id: "faq-wrong",
    q: "분야가 엉뚱하게 붙은 글이 있어요.",
    a: "AI가 아니라 제목과 본문에 나온 낱말로 나누기 때문에 틀린 분류가 섞입니다. 중요한 판단을 하기 전에는 원문을 열어 확인하세요.",
  },
  {
    id: "faq-nobody",
    q: "본문이 없는 글은 왜 그런가요?",
    a: "본문은 게시판에 부담을 주지 않도록 조금씩 나누어 가져옵니다. 아직 차례가 오지 않은 글은 제목만 보이며, 글 화면의 ‘원문’을 누르면 바로 읽을 수 있습니다.",
  },
  {
    id: "faq-ai",
    q: "앱 안에서 AI가 바로 답해 주지는 않나요?",
    a: "네, 요청 글만 만들어 줍니다. 복사해서 평소 쓰는 AI에 붙여 넣으세요.",
    link: { href: "/prompt", label: "AI에게 시킬 말 만들기" },
  },
  {
    id: "faq-tip",
    q: "풍선 도움말은 어떻게 보나요?",
    a: "컴퓨터에서는 메뉴나 버튼, ? 표시에 마우스를 올리면 나옵니다. 휴대폰에서는 ? 표시를 누르세요. 다른 곳을 누르거나 Esc 키를 누르면 닫힙니다.",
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
    guides: GUIDES.filter((g) => hit(g.title, g.lead, ...g.points)),
    terms: TERMS.filter((t) => hit(t.name, t.text)),
    faqs: FAQS.filter((f) => hit(f.q, f.a)),
  };
}
