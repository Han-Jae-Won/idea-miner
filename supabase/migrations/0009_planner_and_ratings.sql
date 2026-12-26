-- 향후 브라우저 저장소(localStorage)에서 서버 DB로 옮길 때 사용할 스키마.
-- (현재 UI는 마이그레이션 적용 전에도 500 오류 없이 localStorage 로 동작한다.)

alter table public.ideas
  add column if not exists status text not null default 'idea' check (status in ('idea', 'preparing', 'submitted', 'done')),
  add column if not exists necessity text not null default 'mid' check (necessity in ('low', 'mid', 'high')),
  add column if not exists contest_fit text not null default 'mid' check (contest_fit in ('low', 'mid', 'high')),
  add column if not exists ease text not null default 'mid' check (ease in ('low', 'mid', 'high')),
  add column if not exists summary_problem text not null default '',
  add column if not exists summary_solution text not null default '',
  add column if not exists summary_impact text not null default '';

create table if not exists public.contest_schedules (
  id         bigint generated always as identity primary key,
  title      text not null,
  deadline   date,
  url        text not null default '',
  idea_id    bigint references public.ideas (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists contest_schedules_deadline_idx on public.contest_schedules (deadline asc nulls last);

create table if not exists public.contest_applications (
  id           bigint generated always as identity primary key,
  contest_name text not null,
  result       text not null default '',
  feedback     text not null default '',
  next_change  text not null default '',
  idea_id      bigint references public.ideas (id) on delete set null,
  applied_at   date not null default current_date,
  created_at   timestamptz not null default now()
);

alter table public.contest_schedules enable row level security;
alter table public.contest_applications enable row level security;
revoke all on public.contest_schedules, public.contest_applications from anon, authenticated;
grant select, insert, update, delete on public.contest_schedules, public.contest_applications to service_role;
