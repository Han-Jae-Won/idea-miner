import { itemHref } from "@/lib/item-ref";
import { dDayLabel } from "@/lib/contests";
import { findItems } from "@/lib/find";
import { formatWon } from "@/lib/bids";
import { articleHref } from "@/lib/path";

export type FindHit = { kind: string; title: string; sub: string; href: string };

const LIMIT = 4;

/** 빠른 찾기가 글자를 칠 때마다 부른다. 로그인은 proxy.ts 가 확인한다 */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  const { contests, bids, ideas, pains } = await findItems(q, LIMIT);
  const hits: FindHit[] = [
    ...contests.map((c) => ({ kind: "공모전", title: c.title, sub: dDayLabel(c.d_day), href: itemHref("contest", c.title) })),
    ...bids.map((b) => ({ kind: "외주", title: b.title, sub: formatWon(b.budget), href: itemHref("bid", b.title) })),
    ...ideas.map((i) => ({ kind: "아이디어", title: i.body.split("\n")[0], sub: "", href: `/ideas/${i.id}` })),
    ...pains.map((p) => ({ kind: "불편", title: p.pains[0], sub: "", href: articleHref(p.id, "/pains") })),
  ];
  return Response.json({ hits }, { headers: { "cache-control": "no-store" } });
}
