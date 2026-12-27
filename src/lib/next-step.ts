import { type Tracked } from "./activity-store";
import { itemHref, itemKey } from "./item-ref";
import { dDayLabel } from "./contests";
import { to } from "./routes";
import type { Todo } from "./workspace-store";

export type NextStep = { say: string; action: string; href: string };
export type HomeFacts = {
  /** ☆ 관심을 누른 공모전 중 일주일 안에 끝나는 것, 가까운 순 */
  urgent: { id: number; title: string; d_day: number | null }[];
  newContests: number;
  idea: { id: number; title: string } | null;
};

const short = (s: string) => (s.length > 24 ? `${s.slice(0, 24).trimEnd()}…` : s);

/** 홈에서 파미가 권할 가장 먼저 할 일 하나. 미루면 못 하게 되는 일부터 고른다 */
export function nextStep(facts: HomeFacts, todos: Todo[], tracked: Tracked): NextStep {
  const sent = (id: number) => {
    const t = tracked[itemKey("contest", id)];
    return t?.stage === "applied" || t?.prep?.includes("submit");
  };
  const urgent = facts.urgent.find((c) => !sent(c.id));
  const closing = (c: { title: string; d_day: number | null }): NextStep => ({
    say: `‘${short(c.title)}’ ${c.d_day === 0 ? "신청이 오늘 끝나요!" : `신청이 곧 끝나요 (${dDayLabel(c.d_day)}).`}`,
    action: "신청 준비하기",
    href: itemHref("contest", c.title),
  });
  if (urgent && (urgent.d_day ?? 99) <= 1) return closing(urgent);

  const todo = todos.find((t) => !t.doneOn);
  if (todo) return { say: `‘${short(todo.text)}’부터 해 볼까요?`, action: "하러 가기", href: todo.href ?? "#today" };
  if (urgent) return closing(urgent);

  const preparing = Object.values(tracked)
    .filter((t) => t.stage === "preparing")
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"))[0];
  if (preparing) return { say: `준비하던 ‘${short(preparing.title)}’, 이어서 해 봐요.`, action: "이어서 하기", href: itemHref(preparing.kind, preparing.title) };
  if (facts.newContests > 0) return { say: `오늘 새 공모전이 ${facts.newContests}건 올라왔어요.`, action: "구경하기", href: to("contests", { sort: "new" }) };
  if (facts.idea) return { say: `‘${short(facts.idea.title)}’, 만들 계획을 짜 볼까요?`, action: "계획 짜기", href: to("prompt", { idea: facts.idea.id, mode: "design" }) };
  return { say: "만들 주제부터 하나 뽑아 봐요.", action: "주제 뽑기", href: to("topics") };
}
