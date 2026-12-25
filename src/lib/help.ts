/**
 * 풍선 도움말의 짧은 글. 화면 곳곳의 ? 버튼과 마우스를 올린 버튼이 여기서 가져다 쓴다.
 * 긴 설명은 도움말 센터(help-guide.ts)에 있고, to 는 그 화면에서 이어 볼 자리다.
 */
export type Tip = { title: string; text: string; to: string };

const tips = {
  // 화면
  home: { title: "홈", text: "오늘 챙길 마감과 새 공고, 만들던 아이디어를 모아 보여 줍니다. 자주 쓰는 화면은 아래 빠른 실행에서 바로 엽니다.", to: "home" },
  contests: { title: "공모", text: "공모전 사이트 여러 곳에서 모은, 지금 접수 중인 공모전입니다. 제목을 누르면 원문이 열립니다.", to: "contests" },
  bids: { title: "외주", text: "공공기관이 나라장터에 올린 소프트웨어 용역 공고입니다. 누가 무엇에 돈을 쓰는지 볼 수 있습니다.", to: "bids" },
  topics: { title: "주제 뽑기", text: "누를 때마다 만들어 볼 만한 한 줄 주제를 새로 보여 줍니다.", to: "topics" },
  ideas: { title: "아이디어", text: "떠오른 생각을 적어 두는 노트입니다. 적으면 이미 올라온 비슷한 글을 찾아 줍니다.", to: "ideas" },
  prompt: { title: "AI에게 시킬 말", text: "ChatGPT, Claude 같은 AI에 붙여 넣을 요청 글을 대신 써 줍니다. 여기서 AI가 바로 답하지는 않습니다.", to: "prompt" },
  insights: { title: "노려볼 분야", text: "글, 불편, 외주 공고, 공모전을 분야별로 견주어 지금 살펴볼 만한 분야를 골라 줍니다.", to: "insights" },
  pains: { title: "불편 모음", text: "만든 사람이 “이게 불편해서 만들었다”고 적은 문장만 모았습니다.", to: "pains" },
  articles: { title: "글 찾기", text: "OKKY 홍보 게시판에 올라온 글을 검색합니다. 처음에는 사이드프로젝트 글만 보입니다.", to: "articles" },
  trends: { title: "흐름", text: "어떤 분야의 글이 늘고 주는지, 아직 아무도 만들지 않은 조합은 무엇인지 봅니다.", to: "trends" },
  news: { title: "뉴스 실마리", text: "정부 정책뉴스에서 풀 문제, 바뀌는 제도처럼 아이디어가 될 문장을 골라 보여 줍니다.", to: "news" },
  saved: { title: "저장함", text: "☆ 저장을 누른 글, 외주 공고, 공모전, 뉴스가 모입니다.", to: "saved" },
  help: { title: "도움말", text: "화면별 사용법과 낱말 풀이, 자주 묻는 질문을 모아 두었습니다.", to: "" },

  // 메뉴 묶음
  groupContests: { title: "공모", text: "접수 중인 공모전과 공공 외주 공고를 봅니다.", to: "contests" },
  groupMake: { title: "만들기", text: "주제를 뽑고, 아이디어를 적고, AI에게 시킬 말을 만듭니다.", to: "topics" },
  groupData: { title: "자료", text: "모아 둔 글과 흐름, 뉴스를 찾아봅니다.", to: "articles" },

  // 홈의 구역
  today: { title: "오늘 할 일", text: "저장한 공모 중 7일 안에 마감되는 것, 오늘 올라온 공고, 적어 둔 아이디어가 있을 때만 나타납니다.", to: "home" },
  urgent: { title: "마감 임박 공모", text: "저장함에 넣은 공모전 중 마감이 7일 안으로 다가온 것입니다. 가까운 순서로 3건까지 보입니다.", to: "home" },
  fresh: { title: "새 공고", text: "오늘 0시(한국 시간) 이후 새로 올라온 공고입니다. 외주 건수에는 운영·유지보수 공고도 들어갑니다.", to: "home" },
  making: { title: "진행 중 제작", text: "적어 둔 아이디어 중 가장 최근 것입니다. 이어서 만들기를 누르면 그 아이디어가 열립니다.", to: "home" },
  quick: { title: "빠른 실행", text: "자주 쓰는 화면으로 바로 가는 버튼입니다.", to: "home" },

  // 분야별 신호와 숫자
  interest: { title: "관심(관심도)", text: "같은 달에 올라온 글끼리 조회수를 견준 순위입니다. 0~100이고 50이 보통이며, 높을수록 사람들이 많이 봅니다.", to: "term-interest" },
  room: { title: "여유", text: "최근 3개월에 올라온 글 수입니다. 적을수록 만드는 사람이 적어 끼어들 자리가 있습니다.", to: "term-room" },
  pain: { title: "불편", text: "그 분야의 글 중 불편해서 만들었다고 적은 글의 비율입니다. 높을수록 풀 문제가 뚜렷합니다.", to: "term-pain" },
  bid: { title: "외주", text: "지금 접수 중인 나라장터 구축·개발 공고 수입니다. 돈을 내고 맡기는 곳이 있다는 뜻입니다.", to: "term-bid" },
  contest: { title: "공모전", text: "지금 접수 중인 개발·창업 공모전 중 제목이 이 분야인 것의 수입니다.", to: "term-contest" },
  best: { title: "지금 노려볼 분야", text: "관심, 여유, 불편, 외주, 공모전 다섯 신호 중 두 개 이상 켜진 분야를 많이 켜진 순서로 3개까지 보여 줍니다.", to: "insights" },
  signals: { title: "신호판", text: "분야마다 다섯 신호가 켜졌는지 보여 줍니다. 칸 위의 신호 이름을 누르면 뜻이 나옵니다.", to: "insights" },
  compare: { title: "만드는 쪽과 맡기는 쪽", text: "공고 비중이 글 비중보다 큰 분야는 맡기는 곳에 견주어 만드는 사람이 적은 분야입니다.", to: "insights" },
  systems: { title: "되풀이되는 시스템", text: "비슷한 시스템을 여러 기관이 따로 맡긴 경우입니다. 하나로 만들어 여러 곳에 팔 수 있는 후보로 봅니다.", to: "insights" },
  chart: { title: "아이디어 발굴 차트", text: "왼쪽일수록 최근 글이 적고, 위쪽일수록 관심이 높습니다. 왼쪽 위의 색칠한 구역부터 보세요.", to: "trends" },
  share: { title: "분야별 비중", text: "전체 글 중 그 분야가 차지하는 몫입니다. ▲는 3%p 이상 늘어 붐비기 시작한 분야, ▼는 그만큼 줄어든 분야입니다.", to: "term-share" },
  gaps: { title: "분야 × 플랫폼", text: "빈 칸은 아직 글이 없는 조합입니다. 기회일 수도 있고, 수요가 없어서 비었을 수도 있습니다.", to: "trends" },

  // 버튼
  save: { title: "저장", text: "저장함에 넣어 둡니다. 저장한 뒤 다시 누르면 취소됩니다.", to: "saved" },
  saveArticle: { title: "저장", text: "저장함에 넣어 둡니다. 화면 아래에서 메모를 함께 적거나 저장을 취소할 수 있습니다.", to: "saved" },
  toPrompt: { title: "AI 프롬프트", text: "이 내용으로 AI에게 시킬 말을 만듭니다. 만든 글은 쓰는 AI에 붙여 넣으면 됩니다.", to: "prompt" },
  keep: { title: "노트에 담기", text: "이 주제를 아이디어 노트에 적어 둡니다.", to: "ideas" },
  redraw: { title: "다시 뽑기", text: "새 주제를 보여 줍니다. 지금 주제는 ← 이전으로 돌아오면 다시 나옵니다.", to: "topics" },
  research: { title: "벤치마킹·아이디어", text: "무엇을 만들지 찾는 단계입니다. 이미 있는 서비스를 조사하고 차별점을 찾아 달라고 요청합니다.", to: "prompt" },
  design: { title: "서비스 설계", text: "무엇을 만들지 정한 다음 단계입니다. 기능, 화면, 데이터 구조, 개발 순서를 짜 달라고 요청합니다.", to: "prompt" },

  // 외주 일 종류와 뉴스 실마리
  build: { title: "구축·개발", text: "시스템을 새로 만들거나 크게 고치는 일입니다.", to: "bids" },
  maintain: { title: "운영·유지보수", text: "이미 있는 시스템을 돌보는 일입니다. 해마다 다시 맡기는 경우가 많습니다.", to: "bids" },
  plan: { title: "기획·컨설팅", text: "만들기 전에 계획을 세우거나 조언하는 일입니다.", to: "bids" },
  cluePain: { title: "풀 문제", text: "누가 무엇 때문에 불편하거나 어려운지 말한 문장입니다.", to: "news" },
  clueRule: { title: "바뀌는 제도", text: "새 의무나 절차가 생긴다는 문장입니다. 이를 돕는 도구가 필요해질 수 있습니다.", to: "news" },
  clueMoney: { title: "지원·모집", text: "지원금이나 참여 기업을 모집한다는 문장입니다.", to: "news" },
  clueData: { title: "열린 데이터", text: "공공데이터가 새로 공개된다는 문장입니다. 서비스의 재료가 될 수 있습니다.", to: "news" },
} satisfies Record<string, Tip>;

export type TipId = keyof typeof tips;
export const TIPS: Record<TipId, Tip> = tips;

/** 도움말 센터에서 이어 볼 주소 */
export const helpHref = (id: TipId) => (TIPS[id].to ? `/help#${TIPS[id].to}` : "/help");
