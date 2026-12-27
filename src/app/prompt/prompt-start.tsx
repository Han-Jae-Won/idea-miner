"use client";

import { StartExample } from "@/components/start-example";
import { exampleHref, EXAMPLES, START_EXAMPLES } from "@/lib/examples";
import { usePromptMode } from "./prompt-mode";

/** 아직 아무것도 고르지 않았을 때의 예시. 위에서 고른 종류 그대로 이어서 연다 */
export function PromptStart() {
  return <StartExample example={START_EXAMPLES.prompt} action={{ href: exampleHref(EXAMPLES[0], usePromptMode()), label: "이 예시로 만들어 보기" }} help="prompt" />;
}
