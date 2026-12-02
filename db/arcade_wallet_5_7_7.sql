begin;
create table public.moymir_arcade_wallet(family_id uuid not null references public.families(id) on delete cascade,child_id uuid not null references auth.users(id) on delete cascade,epoch int not null default 0,carry int not null default 0 check(carry between 0 and 999),primary key(family_id,child_id));
create table public.moymir_arcade_runs(family_id uuid not null references public.families(id) on delete cascade,child_id uuid not null references auth.users(id) on delete cascade,id uuid not null,epoch int not null,game text not null check(game in ('runner','maze','orbit','repair','memory')),score int not null check(score between 1 and 150000),updated_at timestamptz not null default now(),primary key(family_id,child_id,id));
create table public.moymir_arcade_exchanges(id uuid primary key default gen_random_uuid(),family_id uuid not null references public.families(id) on delete cascade,child_id uuid not null references auth.users(id) on delete cascade,epoch int not null,points bigint not null check(points>=20000 and points%1000=0),status text not null default 'pending' check(status in ('pending','approved','rejected')),created_at timestamptz not null default now(),reviewed_at timestamptz);
create unique index arcade_one_pending on public.moymir_arcade_exchanges(family_id,child_id) where status='pending';
create index arcade_runs_epoch on public.moymir_arcade_runs(family_id,child_id,epoch);
alter table public.moymir_arcade_wallet enable row level security;
alter table public.moymir_arcade_runs enable row level security;
alter table public.moymir_arcade_exchanges enable row level security;
revoke all on public.moymir_arcade_wallet,public.moymir_arcade_runs,public.moymir_arcade_exchanges from public,anon,authenticated;
grant select on public.moymir_arcade_wallet,public.moymir_arcade_runs,public.moymir_arcade_exchanges to authenticated;
create policy arcade_wallet_read on public.moymir_arcade_wallet for select to authenticated using(public.has_family_role(family_id,'parent') or (child_id=(select auth.uid()) and public.has_family_role(family_id,'child')));
create policy arcade_runs_read on public.moymir_arcade_runs for select to authenticated using(public.has_family_role(family_id,'parent') or (child_id=(select auth.uid()) and public.has_family_role(family_id,'child')));
create policy arcade_exchange_read on public.moymir_arcade_exchanges for select to authenticated using(public.has_family_role(family_id,'parent') or (child_id=(select auth.uid()) and public.has_family_role(family_id,'child')));
create function public.moymir_arcade_submit(p_family uuid,p_epoch int,p_id uuid,p_game text,p_score int) returns text language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); e int;
begin
 if u is null or not public.has_family_role(p_family,'child') then raise exception 'Child membership required' using errcode='42501';end if;
 if p_score is null or p_score not between 1 and 150000 or p_game is null or p_game not in ('runner','maze','orbit','repair','memory') or p_id is null or p_epoch is null then raise exception 'Invalid arcade score';end if;
 perform 1 from public.family_members where family_id=p_family and user_id=u and role='child' for update;
 if not found then raise exception 'Child membership required';end if;
 insert into public.moymir_arcade_wallet(family_id,child_id) values(p_family,u) on conflict do nothing;
 select epoch into e from public.moymir_arcade_wallet where family_id=p_family and child_id=u;
 if e<>p_epoch then return 'old_epoch';end if;
 if exists(select 1 from public.moymir_arcade_exchanges where family_id=p_family and child_id=u and status='pending') then return 'pending';end if;
 insert into public.moymir_arcade_runs(family_id,child_id,id,epoch,game,score) values(p_family,u,p_id,e,p_game,p_score)
 on conflict(family_id,child_id,id) do update set score=greatest(public.moymir_arcade_runs.score,excluded.score),updated_at=now()
 where public.moymir_arcade_runs.epoch=excluded.epoch and public.moymir_arcade_runs.game=excluded.game;
 return 'ok';
end;$f$;
create function public.moymir_arcade_request(p_family uuid) returns uuid language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid(); e int; n bigint; r uuid;
begin
 if u is null or not public.has_family_role(p_family,'child') then raise exception 'Child membership required' using errcode='42501';end if;
 perform 1 from public.family_members where family_id=p_family and user_id=u and role='child' for update;
 if not found then raise exception 'Child membership required';end if;
 select id into r from public.moymir_arcade_exchanges where family_id=p_family and child_id=u and status='pending';if r is not null then return r;end if;
 select epoch,carry into e,n from public.moymir_arcade_wallet where family_id=p_family and child_id=u;
 if not found then raise exception 'Not enough points';end if;
 n:=n+(select coalesce(sum(score),0) from public.moymir_arcade_runs where family_id=p_family and child_id=u and epoch=e);
 n:=n/1000*1000;
 if n<20000 or n>1000000000 then raise exception 'Invalid exchange amount';end if;
 insert into public.moymir_arcade_exchanges(family_id,child_id,epoch,points) values(p_family,u,e,n) returning id into r;return r;
end;$f$;
create function public.moymir_arcade_review(p_family uuid,p_request uuid,p_approve boolean) returns text language plpgsql security definer set search_path='' as $f$
declare r public.moymir_arcade_exchanges%rowtype;e int;n bigint;
begin
 if auth.uid() is null or not public.has_family_role(p_family,'parent') then raise exception 'Parent membership required' using errcode='42501';end if;
 if p_approve is null then raise exception 'Decision required';end if;
 select * into r from public.moymir_arcade_exchanges where family_id=p_family and id=p_request;
 if not found then raise exception 'Request not found';end if;
 perform 1 from public.family_members where family_id=p_family and user_id=r.child_id and role='child' for update;
 if not found then raise exception 'Child membership required';end if;
 select * into r from public.moymir_arcade_exchanges where family_id=p_family and id=p_request for update;
 if r.status<>'pending' then return r.status;end if;
 if p_approve then
 select epoch,carry into e,n from public.moymir_arcade_wallet where family_id=p_family and child_id=r.child_id for update;
 if e is distinct from r.epoch then raise exception 'Expired request';end if;
 n:=n+(select coalesce(sum(score),0) from public.moymir_arcade_runs where family_id=p_family and child_id=r.child_id and epoch=e);
 if n<r.points or n-r.points>999 then raise exception 'Exchange amount changed';end if;
 insert into public.point_ledger(family_id,child_id,delta) values(p_family,r.child_id,(r.points/1000)::int);
 update public.moymir_arcade_wallet set epoch=epoch+1,carry=(n-r.points)::int where family_id=p_family and child_id=r.child_id;
 end if;
 update public.moymir_arcade_exchanges set status=case when p_approve then 'approved' else 'rejected' end,reviewed_at=now() where id=r.id;
 return case when p_approve then 'approved' else 'rejected' end;
end;$f$;
revoke all on function public.moymir_arcade_submit(uuid,int,uuid,text,int),public.moymir_arcade_request(uuid),public.moymir_arcade_review(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.moymir_arcade_submit(uuid,int,uuid,text,int),public.moymir_arcade_request(uuid),public.moymir_arcade_review(uuid,uuid,boolean) to authenticated;
commit;
create function public.moymir_arcade_snapshot(p_family uuid,p_child uuid) returns jsonb language sql stable security invoker set search_path='' as $f$
 select jsonb_build_object('epoch',coalesce(w.epoch,0),'points',coalesce(w.carry,0)+(select coalesce(sum(r.score),0) from public.moymir_arcade_runs r where r.family_id=p_family and r.child_id=p_child and r.epoch=coalesce(w.epoch,0)),'pending',(select to_jsonb(e) from public.moymir_arcade_exchanges e where e.family_id=p_family and e.child_id=p_child and e.status='pending'),'last',(select to_jsonb(e) from public.moymir_arcade_exchanges e where e.family_id=p_family and e.child_id=p_child order by created_at desc limit 1))
 from (select 1) a left join public.moymir_arcade_wallet w on w.family_id=p_family and w.child_id=p_child;
$f$;
revoke all on function public.moymir_arcade_snapshot(uuid,uuid) from public,anon,authenticated;
grant execute on function public.moymir_arcade_snapshot(uuid,uuid) to authenticated;
begin;
do $patch$ declare d text;m text;begin
 select pg_get_functiondef('public.moymir_arcade_review(uuid,uuid,boolean)'::regprocedure) into d;
 m:='insert into public.point_ledger(family_id,child_id,delta) values(p_family,r.child_id,(r.points/1000)::int);';
 if strpos(d,m)=0 then raise exception 'Arcade review changed';end if;
 execute replace(d,m,'-- Approved exchanges are the immutable arcade credit source.');
 select pg_get_functiondef('public.moymir_family_overview(uuid,uuid)'::regprocedure) into d;
 m:='select coalesce(sum(points_awarded),0),count(*) filter(where activity_date between v_today-6 and v_today) into v_daily,v_daily7';
 if strpos(d,m)=0 then raise exception 'Overview changed';end if;
 execute replace(d,m,'v_credit:=v_credit+(select coalesce(sum(points/1000),0) from public.moymir_arcade_exchanges where family_id=p_family and child_id=p_child and status=''approved'');'||chr(10)||m);
 select pg_get_functiondef('public.review_reward(uuid,boolean)'::regprocedure) into d;
 m:='select coalesce(sum(points_awarded),0) into v_daily from public.daily_chore_completions';
 if strpos(d,m)=0 then raise exception 'Reward review changed';end if;
 execute replace(d,m,'v_credit:=v_credit+(select coalesce(sum(points/1000),0) from public.moymir_arcade_exchanges where family_id=v_request.family_id and child_id=v_request.child_id and status=''approved'');'||chr(10)||m);
end;$patch$;
commit;
