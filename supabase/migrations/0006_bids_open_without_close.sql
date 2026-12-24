-- 마감일이 안 적힌 공고도 올라온 지 14일까지는 접수 중으로 센다 (src/lib/bids.ts 의 OPEN_DAYS_WITHOUT_CLOSE 와 같은 값)
create or replace function public.bid_facets(open_only boolean, only_work text default null, only_topic text default null, q text default null)
returns table(facet text, name text, cnt bigint)
language sql stable set search_path = public as $$
  with b as (
    select work, topics from bids
    where coalesce(notice_kind, '') not like '%취소%'
      and (not open_only or close_at > now() or (close_at is null and notice_at > now() - interval '14 days'))
      and (q is null or title ilike '%' || q || '%' or agency ilike '%' || q || '%' or demand_org ilike '%' || q || '%')
  )
  select 'work', work, count(*) from b where only_topic is null or only_topic = any(topics) group by work
  union all
  select 'topic', t, count(*) from b, unnest(topics) t where only_work is null or work = only_work group by t;
$$;
revoke all on function public.bid_facets(boolean, text, text, text) from public, anon, authenticated;
grant execute on function public.bid_facets(boolean, text, text, text) to service_role;
