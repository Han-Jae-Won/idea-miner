-- OKKY 홍보 게시판 수집 테이블
create extension if not exists pg_trgm;

create table if not exists public.articles (
  id                bigint primary key,            -- OKKY 글 번호 (/articles/{id})
  title             text not null,
  author_id         bigint,
  author_nickname   text,
  tags              text[] not null default '{}',
  view_count        integer,
  note_count        integer,                       -- 댓글 수
  scrap_count       integer,
  vote_count        integer,
  cover_image       text,
  created_at        timestamptz,                   -- OKKY 작성 시각 (KST → timestamptz)
  body_html         text,                          -- 상세 페이지 본문 HTML
  body_text         text,                          -- 태그 제거한 본문 (검색·분류용)
  detail_fetched_at timestamptz,                   -- 본문 수집 시각 (null = 아직 안 가져옴)
  detail_error      text,
  first_seen_at     timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists articles_created_at_idx on public.articles (created_at desc);
create index if not exists articles_tags_idx on public.articles using gin (tags);
create index if not exists articles_title_trgm_idx on public.articles using gin (title gin_trgm_ops);
create index if not exists articles_detail_pending_idx on public.articles (id desc) where detail_fetched_at is null;

-- 수집 진행 상태 (백필 이어하기 등)
create table if not exists public.crawl_state (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- 개인용: 공개 키(anon)로는 아무것도 못 읽게 RLS만 켜고 정책은 두지 않음.
-- 앱/수집기는 서버에서 service_role 키로만 접근.
alter table public.articles enable row level security;
alter table public.crawl_state enable row level security;

-- 많이 쓰인 태그 (목록 화면 필터 칩용)
create or replace function public.top_tags(max_count int default 30)
returns table(tag text, cnt bigint)
language sql stable
set search_path = public
as $$
  select t as tag, count(*) as cnt
  from public.articles, unnest(tags) as t
  group by t
  order by cnt desc
  limit max_count;
$$;
revoke execute on function public.top_tags(int) from public, anon, authenticated;
