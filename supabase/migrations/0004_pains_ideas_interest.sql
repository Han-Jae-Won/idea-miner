-- 1) 글에서 뽑은 "이런 게 불편해서 만들었다" 문장 (src/lib/pains.ts, 분류할 때 함께 채움)
alter table public.articles add column if not exists pains text[] not null default '{}';
create index if not exists articles_with_pains_idx on public.articles (created_at desc) where pains <> '{}';

-- 2) 내 아이디어 노트
create table if not exists public.ideas (
  id         bigint generated always as identity primary key,
  body       text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ideas enable row level security; -- 다른 테이블처럼 정책 없이 서버(service_role)만 접근
revoke all on public.ideas from anon, authenticated;
grant select, insert, update, delete on public.ideas to service_role;

-- 영어·숫자는 낱말 단위로("ai"가 "email"에 걸리지 않게), 네 글자 이상 한글은 띄어쓰기를 무시하고 찾는다
create or replace function public.term_in(hay text, term text) returns boolean
language sql immutable parallel safe set search_path = public as $$
  select case
    when term ~ '^[a-z0-9]+$' then hay ~ ('(^|[^a-z0-9])' || term || '([^a-z0-9]|$)')
    when length(term) >= 4 then position(term in replace(hay, ' ', '')) > 0
    else position(term in hay) > 0
  end;
$$;

-- 3) 아이디어와 낱말이 겹치는 사이드프로젝트 글.
--    드문 낱말이 겹칠수록, 본문보다 제목·태그에서 겹칠수록 점수가 높다.
--    score: 0~1, 아이디어의 낱말이 전부 제목에 있으면 1. 어느 글에도 없는 낱말은 계산에서 뺀다.
create or replace function public.similar_articles(terms text[], max_count int default 10, min_score numeric default 0.25)
returns table(id bigint, title text, created_at timestamptz, author_nickname text, view_count int, matched text[], score numeric)
language sql stable set search_path = public as $$
  with docs as (
    select a.id, lower(a.title || ' ' || array_to_string(a.tags, ' ')) as head, lower(left(coalesce(a.body_text, ''), 4000)) as body
    from articles a where a.kind = 'project'
  ), hits as (
    select d.id, t.term, h.w
    from (select distinct lower(x) as term from unnest(terms) x where length(x) >= 2) t
    cross join docs d
    cross join lateral (
      select case when term_in(d.head, t.term) then 1.0 when term_in(d.body, t.term) then 0.4 end as w
    ) h
    where h.w is not null
  ), idf as (
    select term, ln((select count(*) from docs)::numeric / count(*) + 1) as v from hits group by term
  ), ranked as (
    select h.id, array_agg(h.term order by i.v desc) as matched, sum(h.w * i.v) / (select sum(v) from idf) as score
    from hits h join idf i using (term) group by h.id
  )
  select a.id, a.title, a.created_at, a.author_nickname, a.view_count, r.matched, round(r.score, 2)
  from ranked r join articles a using (id)
  where r.score >= min_score
  order by r.score desc, a.created_at desc
  limit max_count;
$$;

-- 4) 관심도에서 테스터 모집 글 제외. 테스터 모집 글은 서로 눌러 주는 품앗이로 조회수가 높아
--    그 글이 많은 분야의 관심도가 부풀려진다. 글 수(recent_cnt, base_cnt)에는 그대로 넣는다.
--    interest_cnt: 관심도를 계산한 글 수. interest 는 그런 글이 없으면 null.
create or replace function public.is_tester_post(title text) returns boolean
language sql immutable parallel safe set search_path = public as $$
  select title ~ '테스터|비공개\s?테스트|클로즈드\s?테스트|맞테스트|품앗이';
$$;

drop function if exists public.topic_share_trends(int, int, text);
create function public.topic_share_trends(recent_months int default 3, base_months int default 12, only_kind text default 'project')
returns table(topic text, recent_cnt bigint, base_cnt bigint, recent_total bigint, base_total bigint, interest numeric, interest_cnt bigint)
language sql stable set search_path = public as $$
  with p as (
    select date_trunc('month', now() at time zone 'Asia/Seoul') - make_interval(months => recent_months - 1) as recent_start,
           date_trunc('month', now() at time zone 'Asia/Seoul') - make_interval(months => recent_months - 1 + base_months) as base_start
  ), a as (
    select ar.topics, is_tester_post(ar.title) as tester,
           (ar.created_at at time zone 'Asia/Seoul') >= p.recent_start as is_recent,
           percent_rank() over (
             partition by date_trunc('month', ar.created_at at time zone 'Asia/Seoul'), is_tester_post(ar.title)
             order by coalesce(ar.view_count, 0)
           ) * 100 as view_rank
    from articles ar cross join p
    where (only_kind is null or ar.kind = only_kind)
      and (ar.created_at at time zone 'Asia/Seoul') >= p.base_start
  ), totals as (
    select count(*) filter (where is_recent) as recent_total, count(*) filter (where not is_recent) as base_total from a
  )
  select t, count(*) filter (where a.is_recent), count(*) filter (where not a.is_recent),
         totals.recent_total, totals.base_total,
         round((avg(a.view_rank) filter (where not a.tester))::numeric, 0),
         count(*) filter (where not a.tester)
  from a cross join totals, unnest(a.topics) t
  group by t, totals.recent_total, totals.base_total;
$$;

revoke execute on function public.similar_articles(text[], int, numeric) from public, anon, authenticated;
revoke execute on function public.term_in(text, text) from public, anon, authenticated;
revoke execute on function public.is_tester_post(text) from public, anon, authenticated;
revoke execute on function public.topic_share_trends(int, int, text) from public, anon, authenticated;
grant execute on function public.similar_articles(text[], int, numeric) to service_role;
grant execute on function public.term_in(text, text) to service_role;
grant execute on function public.is_tester_post(text) to service_role;
grant execute on function public.topic_share_trends(int, int, text) to service_role;
