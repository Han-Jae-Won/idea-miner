/**
 * 풍선 도움말의 짧은 글. 화면 곳곳의 ? 버튼과 마우스를 올린 버튼이 여기서 가져다 쓴다. 쉬운 말로 한두 문장만 쓴다.
 * 긴 설명은 도움말 센터(help-guide.ts)에 있고, to 는 그 화면에서 이어 볼 자리다.
 */
export type Tip = { title: string; text: string; to: string };

const tips = {
  // 화면
  home: { title: "홈", text: "오늘 챙길 일을 모아 보여 줘요.", to: "home" },
  contests: { title: "공모", text: "지금 신청할 수 있는 공모전이에요.", to: "contests" },
  bids: { title: "외주", text: "공공기관이 돈을 내고 맡기는 프로그램 일이에요.", to: "bids" },
  topics: { title: "주제 뽑기", text: "누를 때마다 만들어 볼 만한 주제를 보여 줘요.", to: "topics" },
  ideas: { title: "아이디어", text: "떠오른 생각을 적으면 비슷한 글을 찾아 줘요.", to: "ideas" },
  prompt: { title: "AI에게 시킬 말", text: "AI에 붙여 넣을 질문을 대신 써 줘요.", to: "prompt" },
  insights: { title: "노려볼 분야", text: "어떤 분야를 만들면 좋을지 골라 줘요.", to: "insights" },
  pains: { title: "불편 모음", text: "“불편해서 만들었다”는 말만 모았어요.", to: "pains" },
  articles: { title: "글 찾기", text: "다른 사람들이 만든 것을 소개한 글이에요.", to: "articles" },
  trends: { title: "흐름", text: "요즘 많이 만드는 것과 아직 안 만든 것을 보여 줘요.", to: "trends" },
  news: { title: "뉴스 실마리", text: "나라 뉴스에서 아이디어가 될 문장을 골랐어요.", to: "news" },
  saved: { title: "저장함", text: "☆ 저장을 누른 것들이 모여요.", to: "saved" },
  help: { title: "도움말", text: "모르는 것이 있을 때 찾아보는 곳이에요.", to: "" },

  // 메뉴 묶음
  groupContests: { title: "공모", text: "공모전과 외주 공고를 봐요.", to: "contests" },
  groupMake: { title: "만들기", text: "주제를 뽑고 아이디어를 키워요.", to: "topics" },
  groupData: { title: "자료", text: "모아 둔 글과 뉴스를 찾아봐요.", to: "articles" },

  // 홈의 구역
  today: { title: "오늘 할 일", text: "오늘 챙길 것이 있을 때만 여기에 나와요.", to: "home" },
  urgent: { title: "곧 끝나는 공모전", text: "저장한 공모전 중에 일주일 안에 끝나는 것이에요.", to: "home" },
  fresh: { title: "새 공고", text: "오늘 새로 올라온 공모전과 외주 공고 수예요.", to: "home" },
  making: { title: "만들고 있는 아이디어", text: "가장 최근에 적은 아이디어예요. 이어서 해 보세요.", to: "home" },
  quick: { title: "바로 가기", text: "자주 쓰는 화면으로 바로 가요.", to: "home" },

  // 분야별 신호와 숫자
  interest: { title: "인기 점수", text: "사람들이 얼마나 많이 보는지예요. 50이 보통이고, 높을수록 인기가 많아요.", to: "term-interest" },
  room: { title: "빈자리", text: "최근 석 달 동안 올라온 글 수예요. 적을수록 만드는 사람이 적어요.", to: "term-room" },
  pain: { title: "불편", text: "“불편해서 만들었다”는 글이 얼마나 많은지예요. 많을수록 풀어 줄 문제가 있어요.", to: "term-pain" },
  bid: { title: "외주", text: "지금 돈을 내고 맡기려는 공공기관 공고 수예요.", to: "term-bid" },
  contest: { title: "공모전", text: "이 분야로 지금 신청할 수 있는 공모전 수예요.", to: "term-contest" },
  best: { title: "지금 노려볼 분야", text: "아래 표에서 파란 칸이 많은 분야를 3개까지 골랐어요.", to: "insights" },
  signals: { title: "점수표", text: "파란 칸이 많을수록 좋은 분야예요. 표 위의 낱말을 누르면 뜻이 나와요.", to: "insights" },
  compare: { title: "만드는 쪽과 맡기는 쪽", text: "주황 막대가 파란 막대보다 길면, 필요한 곳에 비해 만드는 사람이 적어요.", to: "insights" },
  systems: { title: "여러 기관이 똑같이 맡기는 일", text: "여러 기관이 똑같은 것을 따로 맡겼어요. 하나 만들어 여러 곳에 팔 수도 있어요.", to: "insights" },
  chart: { title: "인기는 많고 만든 사람은 적은 곳", text: "왼쪽 위를 보세요. 인기는 많은데 만든 사람은 적은 분야예요.", to: "trends" },
  share: { title: "늘고 준 분야", text: "글 100개 중에 몇 개인지예요. ▲는 요즘 늘어난 분야, ▼는 줄어든 분야예요.", to: "term-share" },
  gaps: { title: "아직 아무도 안 만든 것", text: "빈 칸은 아직 아무도 만들지 않은 조합이에요. 다만 찾는 사람이 없어서 비었을 수도 있어요.", to: "trends" },

  // 버튼
  save: { title: "저장", text: "저장함에 넣어요. 한 번 더 누르면 빠져요.", to: "saved" },
  saveArticle: { title: "저장", text: "저장함에 넣어요. 취소는 화면 맨 아래에서 해요.", to: "saved" },
  copyLink: { title: "링크 복사", text: "공모전 원문 주소를 복사해요. 메신저나 메모에 붙여 넣으세요.", to: "contests" },
  toPrompt: { title: "AI에게 시킬 말", text: "이 내용으로 AI에 붙여 넣을 질문을 써 줘요.", to: "prompt" },
  keep: { title: "노트에 담기", text: "이 주제를 아이디어에 적어 둬요.", to: "ideas" },
  redraw: { title: "다시 뽑기", text: "새 주제를 보여 줘요. ← 이전을 누르면 돌아와요.", to: "topics" },
  research: { title: "비슷한 서비스 찾기", text: "이미 나온 서비스와 무엇이 다를지 AI에게 물어봐요.", to: "prompt" },
  design: { title: "만들 계획 짜기", text: "무엇을 어떤 순서로 만들지 AI에게 물어봐요.", to: "prompt" },

  // 외주 일 종류와 뉴스 실마리
  build: { title: "새로 만들기", text: "새로 만드는 일이에요.", to: "bids" },
  maintain: { title: "관리·고치기", text: "이미 있는 것을 돌보는 일이에요.", to: "bids" },
  plan: { title: "계획 세우기", text: "만들기 전에 계획을 세우는 일이에요.", to: "bids" },
  cluePain: { title: "풀 문제", text: "누가 무엇 때문에 힘든지 말한 문장이에요.", to: "news" },
  clueRule: { title: "바뀌는 제도", text: "규칙이 새로 생기거나 바뀐다는 문장이에요.", to: "news" },
  clueMoney: { title: "지원·모집", text: "돈을 지원하거나 참여할 사람을 모은다는 문장이에요.", to: "news" },
  clueData: { title: "열린 데이터", text: "누구나 쓸 수 있는 자료가 새로 나왔다는 문장이에요.", to: "news" },
} satisfies Record<string, Tip>;

export type TipId = keyof typeof tips;
export const TIPS: Record<TipId, Tip> = tips;

/** 도움말 센터에서 이어 볼 주소 */
export const helpHref = (id: TipId) => (TIPS[id].to ? `/help#${TIPS[id].to}` : "/help");
