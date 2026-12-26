import type { BidRow } from "./bids";
import { mergeContests, type ContestRow, type MergedContest } from "./contests";
import { db } from "./db";
import { likePattern } from "./search-params";

export type FoundBid = Pick<BidRow, "id" | "title" | "agency" | "demand_org" | "budget" | "close_at">;
export type FoundPain = { id: number; title: string; created_at: string | null; pains: string[] };
export type FoundIdea = { id: number; body: string };
export type Found = { contests: MergedContest[]; bids: FoundBid[]; ideas: FoundIdea[]; pains: FoundPain[] };

/** 공모전(접수 중)·외주 공고·내 아이디어·불편을 한 번에 찾는다. 빠른 찾기와 통합 검색이 함께 쓴다 */
export async function findItems(q: string, limit: number): Promise<Found> {
  const p = likePattern(q);
  if (!p) return { contests: [], bids: [], ideas: [], pains: [] };
  const [contests, bids, ideas, pains] = await Promise.all([
    db()
      .from("contests_open")
      .select("id,source,title,host,interests,target,start_date,end_date,url,first_seen_at,d_day,prize_first,prize_total")
      .or(`title.ilike.%${p}%,host.ilike.%${p}%`)
      .order("end_date", { ascending: true, nullsFirst: false })
      .limit(limit * 3), // 같은 공모전을 묶고 나서도 남도록
    db()
      .from("bids")
      .select("id,title,agency,demand_org,budget,close_at")
      .or(`title.ilike.%${p}%,agency.ilike.%${p}%,demand_org.ilike.%${p}%`)
      .order("notice_at", { ascending: false, nullsFirst: false })
      .limit(limit),
    db().from("ideas").select("id,body").or(`body.ilike.%${p}%`).order("created_at", { ascending: false }).limit(limit),
    db()
      .from("articles")
      .select("id,title,created_at,pains")
      .eq("kind", "project")
      .neq("pains", "{}")
      .or(`title.ilike.%${p}%,body_text.ilike.%${p}%`)
      .order("created_at", { ascending: false, nullsFirst: false })
      .limit(limit),
  ]);
  for (const r of [contests, bids, ideas, pains]) if (r.error) throw r.error;
  return {
    contests: mergeContests(contests.data as ContestRow[]).slice(0, limit),
    bids: bids.data as FoundBid[],
    ideas: ideas.data as FoundIdea[],
    pains: pains.data as FoundPain[],
  };
}
