-- 목록에서 바로 저장한 외주 공고와 공모전 (글은 saved_articles)
create table if not exists public.saved_bids (
  bid_id     text primary key references public.bids (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.saved_contests (
  contest_id bigint primary key references public.contests (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.saved_bids enable row level security; -- 다른 테이블처럼 정책 없이 서버(service_role)만 접근
alter table public.saved_contests enable row level security;
revoke all on public.saved_bids, public.saved_contests from anon, authenticated;
grant select, insert, update, delete on public.saved_bids, public.saved_contests to service_role;
