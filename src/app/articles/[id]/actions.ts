"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireLogin } from "@/lib/require-login";

const MEMO_MAX = 1000;

function articleId(formData: FormData): number {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 글 번호입니다");
  return id;
}

export async function saveArticle(formData: FormData) {
  await requireLogin();
  const id = articleId(formData);
  // 위쪽 '저장' 단추는 메모칸 없이 보낸다. 그때 이미 적어 둔 메모를 빈 값으로 덮어쓰지 않는다
  const memo = formData.has("memo") ? { memo: String(formData.get("memo")).trim().slice(0, MEMO_MAX) } : {};
  const { error } = await db()
    .from("saved_articles")
    .upsert({ article_id: id, ...memo, updated_at: new Date().toISOString() }, { onConflict: "article_id" });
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
