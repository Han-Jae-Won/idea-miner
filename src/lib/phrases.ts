import type { Intro } from "./workspace-store";

/** 공모전·외주 신청에 거듭 쓰는 문장의 종류. frame 은 빈칸만 채우면 되는 틀 */
export const PHRASE_KINDS = {
  intro: {
    label: "자기소개",
    frame: "저는 [하는 일]을 하는 [이름]입니다. [관심 있는 문제]를 앱과 웹으로 풀고 있으며, 지금까지 [만든 것]을 만들었습니다.",
  },
  reason: {
    label: "기획 이유",
    frame: "[누가] [어떤 때]마다 [불편한 일]을 겪는 것을 보고 기획했습니다. 지금은 [지금 하는 방법]으로 버티지만 [모자란 점]이 남아 있어, 이를 해결하려고 합니다.",
  },
  career: {
    label: "해 본 일",
    frame: "[언제] [무엇]을 직접 기획하고 만들었습니다. 맡은 일은 [맡은 일]이고, 결과는 [결과]입니다. 주소: [주소]",
  },
  effect: {
    label: "기대 효과",
    frame: "이 서비스를 쓰면 [누가] [무엇]에 쓰던 시간을 줄일 수 있습니다. 첫 [기간] 동안 [확인할 숫자]로 효과를 확인하겠습니다.",
  },
} as const;
export type PhraseKind = keyof typeof PHRASE_KINDS;
export const PHRASE_KIND_IDS = Object.keys(PHRASE_KINDS) as PhraseKind[];

/** 종류가 생기기 전에 적어 둔 것은 모두 소개 문구였다 */
export const phraseKind = (x: Intro): PhraseKind => (x.kind && Object.hasOwn(PHRASE_KINDS, x.kind) ? x.kind : "intro");

/** 종류 순서로 늘어놓는다. 같은 종류 안에서는 적은 순서를 지킨다 */
export const sortPhrases = (list: Intro[]): Intro[] => PHRASE_KIND_IDS.flatMap((k) => list.filter((x) => phraseKind(x) === k));

/** 아직 채우지 않은 [빈칸]이 남았는지 */
export const hasBlank = (text: string): boolean => /\[[^[\]\n]+\]/.test(text);

/** 이름을 비워 두면 종류로 짓는다: "기획 이유", "기획 이유 2" */
export function phraseName(list: Intro[], kind: PhraseKind): string {
  const { label } = PHRASE_KINDS[kind];
  const names = new Set(list.map((x) => x.name));
  let name: string = label;
  for (let n = 2; names.has(name); n++) name = `${label} ${n}`;
  return name;
}
