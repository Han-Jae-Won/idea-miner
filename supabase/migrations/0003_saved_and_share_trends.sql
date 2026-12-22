-- 1) 글 저장 + 한 줄 메모
create table if not exists public.saved_articles (
  article_id bigint primary key references public.articles (id) on delete cascade,
  memo       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists saved_articles_created_idx on public.saved_articles (created_at desc);
alter table public.saved_articles enable row level security; -- 다른 테이블처럼 정책 없이 서버(service_role)만 접근

-- 2) 한 종류 안에서 많이 쓰인 태그. 한 사람이 같은 태그로 도배해도 1번으로 센다.
create or replace function public.top_tags_by_kind(only_kind text default null, max_count int default 20)
returns table(tag text, cnt bigint)
language sql stable set search_path = public as $$
  select t as tag, count(distinct coalesce(a.author_id, -a.id)) as cnt
  from articles a, unnest(a.tags) t
  where only_kind is null or a.kind = only_kind
  group by t
  order by cnt desc, t
  limit max_count;
$$;

-- 3) 분야별 비중 비교. 글이 전체적으로 늘면 건수는 모든 분야가 늘어 보이므로
--    화면에서 recent_cnt/recent_total 과 base_cnt/base_total 을 비교한다.
--    interest: 같은 달에 올라온 글끼리 조회수 순위를 매긴 값의 평균 (0~100, 50 = 보통).
--    오래된 글일수록 조회수가 쌓여 있어서 조회수를 그대로 평균 내면 안 된다.
create or replace function public.topic_share_trends(recent_months int default 3, base_months int default 12, only_kind text default 'project')
returns table(topic text, recent_cnt bigint, base_cnt bigint, recent_total bigint, base_total bigint, interest numeric)
language sql stable set search_path = public as $$
  with p as (
    select date_trunc('month', now() at time zone 'Asia/Seoul') - make_interval(months => recent_months - 1) as recent_start,
           date_trunc('month', now() at time zone 'Asia/Seoul') - make_interval(months => recent_months - 1 + base_months) as base_start
  ), a as (
    select ar.topics,
           (ar.created_at at time zone 'Asia/Seoul') >= p.recent_start as is_recent,
           percent_rank() over (
             partition by date_trunc('month', ar.created_at at time zone 'Asia/Seoul')
             order by coalesce(ar.view_count, 0)
           ) * 100 as view_rank
    from articles ar cross join p
    where (only_kind is null or ar.kind = only_kind)
      and (ar.created_at at time zone 'Asia/Seoul') >= p.base_start
  ), totals as (
    select count(*) filter (where is_recent) as recent_total, count(*) filter (where not is_recent) as base_total from a
  )
  select t, count(*) filter (where a.is_recent), count(*) filter (where not a.is_recent),
         totals.recent_total, totals.base_total, round(avg(a.view_rank)::numeric, 0)
  from a cross join totals, unnest(a.topics) t
  group by t, totals.recent_total, totals.base_total;
$$;

revoke execute on function public.top_tags_by_kind(text, int) from public, anon, authenticated;
revoke execute on function public.topic_share_trends(int, int, text) from public, anon, authenticated;
grant execute on function public.top_tags_by_kind(text, int) to service_role;
grant execute on function public.topic_share_trends(int, int, text) to service_role;
