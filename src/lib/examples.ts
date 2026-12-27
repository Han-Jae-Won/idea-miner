import type { Tag } from "@/components/tags";
import type { Mode } from "./benchmark-prompt";
import { to } from "./routes";

/** 처음 쓰는 사람이 눌러서 바로 시작할 수 있는 예시 */
export const EXAMPLES = [
  {
    title: "교대근무 달력",
    pain: "교대근무표가 바뀔 때마다 가족에게 다시 알려 주는 게 번거로워요.",
    idea: "근무표 사진을 올리면 가족과 함께 보는 달력으로 바꿔 주는 앱",
  },
  {
    title: "동네 분리수거 알리미",
    pain: "이사 온 동네의 분리수거 요일이 자꾸 헷갈려요.",
    idea: "주소를 넣으면 분리수거 요일을 전날 저녁에 알려 주는 웹",
  },
  {
    title: "약 먹는 시간 확인",
    pain: "멀리 사는 부모님이 약을 드셨는지 매번 전화로 확인하기 어려워요.",
    idea: "부모님이 버튼을 한 번 누르면 가족에게 알려 주는 복약 확인 앱",
  },
] as const;

export type Example = (typeof EXAMPLES)[number];

/** 예시로 프롬프트를 여는 주소. 고르지 않으면 만들 계획을 짜 달라는 프롬프트로 연다 */
export const exampleHref = (x: Example, mode: Mode = "design") => to("prompt", { q: `${x.idea}\n불편: ${x.pain}`, mode });

/** 화면이 비어 있을 때 파미가 보여 주는 예시 한 건. 지어낸 것이라 화면에 '예시'라고 적는다 */
export type StartExampleData = { say: string; title: string; tags?: Tag[]; text: string };
export const START_EXAMPLES = {
  contests: {
    say: "해 보고 싶은 공모전에 ‘☆ 관심’을 누르면 여기에 모여요.",
    title: "생활 속 불편을 푸는 앱 공모전",
    tags: [{ text: "D-14" }, { text: "상금 300만원", tone: "strong" }, { text: "누구나" }, { text: "개발·AI·창업", tone: "accent" }],
    text: "관심을 누르면 홈의 ‘오늘 할 일’에 자격 확인, 신청서 쓰기, 제출까지 날짜를 나눠 보여 줘요.",
  },
  bids: {
    say: "눈에 띄는 외주 공고에 ‘☆ 관심’을 누르면 여기에 모여요.",
    title: "주민센터 강좌 예약 누리집 새로 만들기",
    tags: [{ text: "D-7", tone: "amber" }, { text: "4,500만원", tone: "strong" }, { text: "새로 만들기" }],
    text: "금액과 마감일을 먼저 보고, 해 볼 만하면 관심을 눌러요. 홈에서 준비할 일을 날짜별로 알려 줘요.",
  },
  prompt: {
    say: "뭘 적을지 모르겠으면 이 예시로 먼저 해 봐요.",
    title: EXAMPLES[0].idea,
    text: `불편: ${EXAMPLES[0].pain}`,
  },
} satisfies Record<string, StartExampleData>;
