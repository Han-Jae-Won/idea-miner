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

/** 만들 계획을 짜 달라는 프롬프트로 여는 주소 */
export const exampleHref = (x: Example) => to("prompt", { q: `${x.idea}\n불편: ${x.pain}`, mode: "design" });
