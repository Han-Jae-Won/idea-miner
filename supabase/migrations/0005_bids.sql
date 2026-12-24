-- 나라장터 용역 공고 중 소프트웨어 일 (src/lib/collect-bids.ts 가 하루 한 번 채움)
create table if not exists public.bids (
  id            text primary key,          -- 입찰공고번호
  ord           int not null default 0,    -- 차수 (정정·취소되면 올라감)
  title         text not null,
  agency        text,                      -- 공고기관
  demand_org    text,                      -- 수요기관
  budget        bigint,                    -- 배정예산, 없으면 추정가격 (원)
  notice_kind   text,
  notice_at     timestamptz,
  close_at      timestamptz,
  url           text,
  info_biz      boolean not null default false,
  work          text not null default 'other' check (work in ('build', 'maintain', 'plan', 'other')),
  topics        text[] not null default '{}',
  first_seen_at timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists bids_notice_idx on public.bids (notice_at desc);
create index if not exists bids_close_idx on public.bids (close_at);
alter table public.bids enable row level security; -- 다른 테이블처럼 정책 없이 서버(service_role)만 접근
revoke all on public.bids from anon, authenticated;
grant select, insert, update, delete on public.bids to service_role;

-- 화면 칩에 붙는 건수. 고른 조건끼리 서로 반영한다 (분야 건수에는 고른 일 종류가, 일 종류 건수에는 고른 분야가).
create or replace function public.bid_facets(open_only boolean, only_work text default null, only_topic text default null, q text default null)
returns table(facet text, name text, cnt bigint)
language sql stable set search_path = public as $$
  with b as (
    select work, topics from bids
    where coalesce(notice_kind, '') not like '%취소%'
      and (not open_only or close_at > now())
      and (q is null or title ilike '%' || q || '%' or agency ilike '%' || q || '%' or demand_org ilike '%' || q || '%')
  )
  select 'work', work, count(*) from b where only_topic is null or only_topic = any(topics) group by work
  union all
  select 'topic', t, count(*) from b, unnest(topics) t where only_work is null or work = only_work group by t;
$$;
revoke all on function public.bid_facets(boolean, text, text, text) from public, anon, authenticated;
grant execute on function public.bid_facets(boolean, text, text, text) to service_role;
