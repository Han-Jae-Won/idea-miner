/**
 * 자주 쓰는 프롬프트 모음.
 * /prompt 화면의 빠른 복사 카드, /search 통합 검색, 아이디어의 앱·웹 제작 요청 양식에서 함께 쓴다.
 */
export type PromptPreset = {
  id: string;
  title: string;
  category: "조사" | "설계" | "개발" | "공모";
  summary: string;
  body: string;
  href: string;
};

export const PROMPT_PRESETS: PromptPreset[] = [
  {
    id: "benchmark",
    title: "비슷한 서비스 조사",
    category: "조사",
    summary: "국내외 경쟁 서비스 5~8개를 표로 비교하고 공통으로 놓치는 점을 찾습니다.",
    body: "같은 문제를 푸는 국내외 서비스를 5~8개 찾아 이름·링크·대상·핵심 기능·가격·약점을 표로 비교해 주세요. 공통으로 잘하는 것과 놓치는 것을 아래에 정리해 주세요.",
    href: "/prompt?mode=research",
  },
  {
    id: "difference",
    title: "차별점 뽑기",
    category: "조사",
    summary: "기존 서비스의 빈틈에서 내 서비스만의 한 문장 포지셔닝을 만듭니다.",
    body: "기존 서비스가 놓치는 부분에서 차별점 3~5개를 제안하고, 가장 유력한 하나를 '누구를 위한, 무엇이 다른 서비스' 한 문장으로 정리해 주세요.",
    href: "/prompt?mode=research",
  },
  {
    id: "mvp-features",
    title: "첫 버전 핵심 기능 추리기",
    category: "설계",
    summary: "첫 버전에 꼭 필요한 기능 3~5개와 나중으로 미룰 기능을 나눕니다.",
    body: "첫 버전에 꼭 필요한 핵심 기능을 3~5개로 추리고, 각 기능이 푸는 불편을 적어 주세요. 나중으로 미룰 기능과 만들지 않을 기능도 이유와 함께 적어 주세요.",
    href: "/prompt?mode=design",
  },
  {
    id: "requirements",
    title: "상세 요구사항 표 작성",
    category: "설계",
    summary: "기능별 요구사항 번호(R1, R2...)와 완료 조건, 예외 상황을 표로 정리합니다.",
    body: "핵심 기능마다 요구사항 번호(R1, R2…)를 붙이고 기능·요구사항·우선순위(필수/권장/나중)·완료 조건 표로 작성해 주세요. 입력 제한, 빈 화면, 오류 상황도 포함해 주세요.",
    href: "/prompt?mode=design",
  },
  {
    id: "screens-data",
    title: "화면·데이터 구조 설계",
    category: "설계",
    summary: "필요한 화면 목록과 사용자 흐름, 저장할 테이블 구조를 한 번에 정리합니다.",
    body: "필요한 화면을 이름·목적·보여 줄 내용·할 수 있는 일 표로 정리하고, 저장할 데이터 테이블·주요 컬럼·권한을 표로 설계해 주세요.",
    href: "/prompt?mode=design",
  },
  {
    id: "build-plan",
    title: "1~2일 단위 개발 순서",
    category: "개발",
    summary: "하루나 이틀 단위로 쪼갠 작업 순서와 완료 확인 방법을 만듭니다.",
    body: "하루나 이틀 안에 끝낼 수 있는 작업 단위로 순서를 나누고, 각 작업마다 끝났는지 확인하는 방법을 붙여 주세요. 일정이 밀리면 무엇부터 뺄지도 적어 주세요.",
    href: "/prompt?mode=design",
  },
  {
    id: "contest-pitch",
    title: "공모 신청용 한 장 요약 다듬기",
    category: "공모",
    summary: "해결할 불편·만들 것·기대할 변화를 심사 기준에 맞게 설득력 있게 다듬습니다.",
    body: "아래 한 장 요약을 공모전 심사위원이 30초 안에 이해할 수 있게 다듬어 주세요. 문제의 구체성, 실현 가능성, 기대 효과(숫자 지표 포함)가 분명히 드러나게 써 주세요.",
    href: "/prompt?mode=design",
  },
];

export function searchPromptPresets(q: string): PromptPreset[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  return PROMPT_PRESETS.filter((p) =>
    [p.title, p.category, p.summary, p.body].join(" ").toLowerCase().includes(needle),
  );
}
