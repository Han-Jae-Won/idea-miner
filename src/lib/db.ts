import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** 서버 전용 Supabase 클라이언트 (service_role 키). 브라우저로 절대 보내지 말 것. */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 환경변수가 필요합니다");
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

export type ArticleRow = {
  id: number;
  title: string;
  author_id: number | null;
  author_nickname: string | null;
  tags: string[];
  view_count: number | null;
  note_count: number | null;
  scrap_count: number | null;
  vote_count: number | null;
  cover_image: string | null;
  created_at: string | null;
  body_html: string | null;
  body_text: string | null;
  detail_fetched_at: string | null;
  detail_error: string | null;
  kind: string | null;
  topics: string[];
  platforms: string[];
  pains: string[];
  classifier_version: number;
  first_seen_at: string;
  updated_at: string;
};
