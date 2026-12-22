"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { AUTH_COOKIE, expectedToken } from "@/lib/auth";
import { db } from "@/lib/db";

const MEMO_MAX = 1000;

/** 서버 액션은 주소만 알면 직접 부를 수 있으므로 proxy 와 별도로 여기서도 로그인을 확인한다. */
async function requireLogin() {
  const expected = await expectedToken();
  if (expected && (await cookies()).get(AUTH_COOKIE)?.value !== expected) throw new Error("로그인이 필요합니다");
}

function articleId(formData: FormData): number {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 글 번호입니다");
  return id;
}

export async function saveArticle(formData: FormData) {
  await requireLogin();
  const id = articleId(formData);
  const memo = String(formData.get("memo") ?? "").trim().slice(0, MEMO_MAX);
  const { error } = await db()
    .from("saved_articles")
    .upsert({ article_id: id, memo, updated_at: new Date().toISOString() }, { onConflict: "article_id" });
  if (error) throw error;
  revalidatePath(`/articles/${id}`);
}

export async function unsaveArticle(formData: FormData) {
  await requireLogin();
  const id = articleId(formData);
  const { error } = await db().from("saved_articles").delete().eq("article_id", id);
  if (error) throw error;
  revalidatePath(`/articles/${id}`);
}
