-- 규칙 기반 분류 결과
alter table public.articles
  add column if not exists kind text,
  add column if not exists topics text[] not null default '{}',
  add column if not exists platforms text[] not null default '{}',
  add column if not exists classifier_version integer not null default 0;

create index if not exists articles_kind_created_idx on public.articles (kind, created_at desc);
create index if not exists articles_topics_idx on public.articles using gin (topics);
create index if not exists articles_platforms_idx on public.articles using gin (platforms);
create index if not exists articles_classifier_version_idx on public.articles (classifier_version);

-- 월별 글 수 (종류별)
create or replace function public.monthly_kind_counts(months int default 24)
returns table(month date, kind text, cnt bigint)
language sql stable set search_path = public as $$
  select date_trunc('month', created_at at time zone 'Asia/Seoul')::date as month,
         coalesce(kind, 'other') as kind, count(*) as cnt
  from articles
  where created_at >= date_trunc('month', now() at time zone 'Asia/Seoul') - make_interval(months => months - 1)
  group by 1, 2
  order by 1, 2;
$$;

-- 분야별 최근 vs 이전 비교 (사이드프로젝트 글 기준)
-- recent: 최근 recent_months 개월, base: 그 앞 base_months 개월
create or replace function public.topic_trends(recent_months int default 3, base_months int default 12, only_kind text default 'project')
returns table(topic text, recent_cnt bigint, base_cnt bigint, total_cnt bigint, avg_views numeric, avg_notes numeric)
language sql stable set search_path = public as $$
  with b as (
    select date_trunc('month', now() at time zone 'Asia/Seoul') - make_interval(months => recent_months - 1) as recent_start,
           date_trunc('month', now() at time zone 'Asia/Seoul') - make_interval(months => recent_months - 1 + base_months) as base_start
  )
  select t as topic,
         count(*) filter (where (a.created_at at time zone 'Asia/Seoul') >= b.recent_start) as recent_cnt,
         count(*) filter (where (a.created_at at time zone 'Asia/Seoul') >= b.base_start
                            and (a.created_at at time zone 'Asia/Seoul') < b.recent_start) as base_cnt,
         count(*) as total_cnt,
         round(avg(a.view_count), 0) as avg_views,
         round(avg(a.note_count), 1) as avg_notes
  from articles a cross join b, unnest(a.topics) t
  where only_kind is null or a.kind = only_kind
  group by t;
$$;

-- 분야 x 플랫폼 교차표 (사이드프로젝트 글 기준) — 비어 있는 칸 = 아직 아무도 안 만든 조합
create or replace function public.topic_platform_matrix(only_kind text default 'project')
returns table(topic text, platform text, cnt bigint)
language sql stable set search_path = public as $$
  select t as topic, p as platform, count(*) as cnt
  from articles a, unnest(a.topics) t, unnest(a.platforms) p
  where only_kind is null or a.kind = only_kind
  group by 1, 2;
$$;

-- 종류별 전체 개수
create or replace function public.kind_counts()
returns table(kind text, cnt bigint)
language sql stable set search_path = public as $$
  select coalesce(kind, 'other'), count(*) from articles group by 1;
$$;

revoke execute on function public.monthly_kind_counts(int) from public, anon, authenticated;
revoke execute on function public.topic_trends(int, int, text) from public, anon, authenticated;
revoke execute on function public.topic_platform_matrix(text) from public, anon, authenticated;
revoke execute on function public.kind_counts() from public, anon, authenticated;
