"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireLogin } from "@/lib/require-login";

const BODY_MAX = 2000;

function ideaBody(formData: FormData): string {
  const body = String(formData.get("body") ?? "").trim().slice(0, BODY_MAX);
  if (!body) throw new Error("아이디어를 적어 주세요");
  return body;
}

function ideaId(formData: FormData): number {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) throw new Error("잘못된 아이디어 번호입니다");
  return id;
}

export async function addIdea(formData: FormData) {
  await requireLogin();
  const { data, error } = await db().from("ideas").insert({ body: ideaBody(formData) }).select("id").single();
  if (error) throw error;
  revalidatePath("/ideas");
  redirect(`/ideas/${data.id}`);
}

/** 주제 뽑기에서 담기. 화면을 옮기지 않아 여러 개를 이어서 담을 수 있다. 이미 담은 글이면 그대로 둔다 */
export async function keepTopic(formData: FormData) {
  await requireLogin();
  const body = ideaBody(formData);
  const found = await db().from("ideas").select("id").eq("body", body).limit(1);
  if (found.error) throw found.error;
  if (found.data.length === 0) {
    const { error } = await db().from("ideas").insert({ body });
    if (error) throw error;
  }
  revalidatePath("/ideas");
  revalidatePath("/topics");
}

export async function updateIdea(formData: FormData) {
  await requireLogin();
  const id = ideaId(formData);
  const { error } = await db().from("ideas").update({ body: ideaBody(formData), updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
  revalidatePath("/ideas");
  revalidatePath(`/ideas/${id}`);
}

export async function deleteIdea(formData: FormData) {
  await requireLogin();
  const { error } = await db().from("ideas").delete().eq("id", ideaId(formData));
  if (error) throw error;
  revalidatePath("/ideas");
  redirect("/ideas");
}
