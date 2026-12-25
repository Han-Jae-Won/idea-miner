"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireLogin } from "@/lib/require-login";

function newsId(formData: FormData): string {
  const id = String(formData.get("id") ?? "").trim();
  if (!id || id.length > 50) throw new Error("잘못된 뉴스 번호입니다");
  return id;
}

function bidId(formData: FormData): string {
  const id = String(formData.get("id") ?? "").trim();
  if (!id || id.length > 50) throw new Error("잘못된 공고 번호입니다");
  return id;
}

/** 여러 사이트의 같은 공모전은 한 건으로 묶여 보이므로 번호가 여러 개일 수 있다. 첫 번호가 대표 글 */
function contestIds(formData: FormData): number[] {
  const ids = formData.getAll("id").map(Number);
  if (ids.length === 0 || ids.some((id) => !Number.isInteger(id) || id <= 0)) throw new Error("잘못된 공모전 번호입니다");
  return ids;
}

function refresh(list: "/bids" | "/contests" | "/news") {
  revalidatePath(list);
  revalidatePath("/saved");
}

export async function saveBid(formData: FormData) {
  await requireLogin();
  const { error } = await db().from("saved_bids").upsert({ bid_id: bidId(formData) }, { onConflict: "bid_id" });
  if (error) throw error;
  refresh("/bids");
}

export async function unsaveBid(formData: FormData) {
  await requireLogin();
  const { error } = await db().from("saved_bids").delete().eq("bid_id", bidId(formData));
  if (error) throw error;
  refresh("/bids");
}

export async function saveContest(formData: FormData) {
  await requireLogin();
  const { error } = await db().from("saved_contests").upsert({ contest_id: contestIds(formData)[0] }, { onConflict: "contest_id" });
  if (error) throw error;
  refresh("/contests");
}

export async function unsaveContest(formData: FormData) {
  await requireLogin();
  const { error } = await db().from("saved_contests").delete().in("contest_id", contestIds(formData));
  if (error) throw error;
  refresh("/contests");
}

export async function saveNews(formData: FormData) {
  await requireLogin();
  const { error } = await db().from("saved_news").upsert({ news_id: newsId(formData) }, { onConflict: "news_id" });
  if (error) throw error;
  refresh("/news");
}

export async function unsaveNews(formData: FormData) {
  await requireLogin();
  const { error } = await db().from("saved_news").delete().eq("news_id", newsId(formData));
  if (error) throw error;
  refresh("/news");
}
