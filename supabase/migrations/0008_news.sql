-- 정책브리핑 정책뉴스와 거기서 고른 아이디어 실마리 (src/lib/collect-news.ts 가 하루 한 번 채움)
create table if not exists public.news (
  id            text primary key,             -- 정책브리핑 기사 ID
  title         text not null,
  subtitle      text,
  org           text,                         -- 부처
  url           text not null,
  published_at  timestamptz not null,
  body_text     text not null default '',     -- 실마리 규칙이 바뀌면 다시 고르려고 둔다
  topics        text[] not null default '{}',
  clues         jsonb not null default '[]',  -- [{kind, text}] 실마리 문장
  clue_kinds    text[] not null default '{}',
  clue_version  int not null default 0,
  first_seen_at timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists news_published_idx on public.news (published_at desc);
create table if not exists public.saved_news (
  news_id    text primary key references public.news (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.news enable row level security; -- 다른 테이블처럼 정책 없이 서버(service_role)만 접근
alter table public.saved_news enable row level security;
revoke all on public.news, public.saved_news from anon, authenticated;
grant select, insert, update, delete on public.news, public.saved_news to service_role;
