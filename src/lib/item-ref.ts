import { to } from "./routes";

export type ItemKind = "contest" | "bid";
export const itemKey = (kind: ItemKind, id: string | number) => `${kind}:${id}`;

/** 목록에서 그 공고 하나만 찾아 주는 주소. 외주는 관리 일이나 지난 공고도 나오게 한다 */
export function itemHref(kind: ItemKind, title: string): string {
  return kind === "contest" ? to("contests", { q: title }) : to("bids", { q: title, work: "all", status: "all" });
}
