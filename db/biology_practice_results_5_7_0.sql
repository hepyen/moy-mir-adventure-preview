begin;
create table public.moymir_biology_results(
 id uuid primary key default gen_random_uuid(),family_id uuid not null references public.families(id) on delete cascade,child_id uuid not null references auth.users(id) on delete cascade,
 topic text not null check(topic in ('1','4','all')),section text not null check(length(section) between 1 and 90),mode text not null check(mode in ('practice','exam')),
 total int not null check(total between 1 and 240),correct int not null check(correct between 0 and total),duration_seconds int not null check(duration_seconds between 0 and 86400),finished_at timestamptz not null default now());
alter table public.moymir_biology_results enable row level security;
revoke all on public.moymir_biology_results from public,anon,authenticated;
grant select,insert on public.moymir_biology_results to authenticated;
create policy biology_read on public.moymir_biology_results for select to authenticated using (public.has_family_role(family_id,'parent') or (child_id=(select auth.uid()) and public.has_family_role(family_id,'child')));
create policy biology_insert on public.moymir_biology_results for insert to authenticated with check (child_id=(select auth.uid()) and public.has_family_role(family_id,'child'));
create index moymir_biology_results_family_idx on public.moymir_biology_results(family_id,child_id,finished_at desc);
commit;
