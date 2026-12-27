/**
 * 풍선 도움말의 짧은 글. 화면 곳곳의 ? 버튼과 마우스를 올린 버튼이 여기서 가져다 쓴다. 쉬운 말로 한두 문장만 쓴다.
 * 긴 설명은 도움말 센터(help-guide.ts)에 있고, to 는 그 화면에서 이어 볼 자리다.
 */
import { SCRIPTS, type ScriptId } from "./pami";
import { ROUTES } from "./routes";

export type Tip = { title: string; text: string; to: string };

/** 화면 설명은 파미의 말(pami.ts)을 그대로 쓴다. 고칠 때는 pami.ts 만 고치면 풍선 도움말·파미·도움말 센터가 함께 바뀐다 */
type ScreenId = Exclude<ScriptId, "idea">;
const screens = Object.fromEntries(
  (Object.keys(SCRIPTS) as ScriptId[])
    .filter((id): id is ScreenId => id !== "idea")
    .map((id) => [id, { title: ROUTES[id].label, text: SCRIPTS[id].what, to: id === "help" ? "" : id }]),
) as Record<ScreenId, Tip>;

const tips = {
  ...screens,

  // 메뉴 묶음
  groupContests: { title: "공모", text: "공모전과 외주 공고를 봐요.", to: "contests" },
  groupMake: { title: "만들기", text: "주제를 뽑고 아이디어를 키워요.", to: "topics" },
  groupData: { title: "자료", text: "모아 둔 글과 뉴스를 찾아봐요.", to: "articles" },

  groupSaved: { title: "저장함", text: "표시해 둔 것과 내가 만든 것을 다시 봐요.", to: "saved" },

  // 홈의 구역
  today: { title: "오늘 할 일", text: "직접 적거나, 다른 화면에서 ‘+ 오늘 할 일’을 눌러 넣어요. 끝낸 것은 다음 날 사라져요.", to: "home" },
  schedule: { title: "신청 준비 일정", text: "관심 표시한 공고의 마감일에서 거꾸로 세어, 지금 할 준비를 하나씩 알려 줘요. 늦은 것은 오늘로 당겨요.", to: "home" },
  applyNews: { title: "공모·외주 소식", text: "최근 30일 정부 뉴스 중 공모, 창업, 외주와 닿는 것만 3건까지 골랐어요. 모집이 끝난 소식도 있어요.", to: "home" },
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
  copyLink: { title: "링크 복사", text: "주소를 복사해요. 메신저나 메모에 붙여 넣으세요.", to: "contests" },
  toPrompt: { title: "AI에게 시킬 말", text: "이 내용으로 AI에 붙여 넣을 질문을 써 줘요.", to: "prompt" },
  toApply: { title: "신청 글 쓰기", text: "이 공고에 낼 글의 초안을 AI에게 맡길 질문을 써 줘요.", to: "prompt" },
  intro: { title: "자주 쓰는 문장", text: "자기소개나 기획 이유처럼 신청할 때마다 쓰는 문장을 적어 두고 한 번 눌러 복사해요.", to: "prompt" },
  keep: { title: "아이디어에 담기", text: "이 주제를 아이디어에 적어 둬요.", to: "ideas" },
  redraw: { title: "다시 뽑기", text: "새 주제를 보여 줘요. ← 이전을 누르면 돌아와요.", to: "topics" },
  research: { title: "비슷한 서비스 찾기", text: "이미 나온 서비스와 무엇이 다를지 AI에게 물어봐요.", to: "prompt" },
  design: { title: "만들 계획 짜기", text: "무엇을 어떤 순서로 만들지 AI에게 물어봐요.", to: "prompt" },
  apply: { title: "신청 글 쓰기", text: "공모전이나 외주에 낼 글의 초안을 AI에게 맡겨요.", to: "prompt" },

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
