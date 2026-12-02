begin;
alter table public.moymir_arcade_exchanges add column points_per_coin int not null default 1000 check(points_per_coin in (1000,2000));
alter table public.moymir_arcade_exchanges alter column points_per_coin set default 2000;
alter table public.moymir_arcade_exchanges add column coins bigint generated always as (points / points_per_coin) stored;
alter table public.moymir_arcade_exchanges drop constraint moymir_arcade_exchanges_points_check;
alter table public.moymir_arcade_exchanges add constraint moymir_arcade_exchanges_points_check check(points>=points_per_coin and points%points_per_coin=0 and (points_per_coin=1000 or coins<=100));
alter table public.moymir_arcade_wallet drop constraint moymir_arcade_wallet_carry_check;
alter table public.moymir_arcade_wallet alter column carry type bigint;
alter table public.moymir_arcade_wallet add constraint moymir_arcade_wallet_carry_check check(carry>=0);
-- Preserve confirmed legacy credits and release pending legacy requests without spending points.
update public.moymir_arcade_exchanges set status='rejected',reviewed_at=clock_timestamp() where status='pending' and points_per_coin=1000;
create index arcade_approved_day on public.moymir_arcade_exchanges(family_id,child_id,reviewed_at) where status='approved';
create or replace function public.moymir_arcade_request(p_family uuid) returns uuid language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid();e int;n bigint;r uuid;spent bigint;day_start timestamptz;day_end timestamptz;local_day date;
begin
 if u is null or not public.has_family_role(p_family,'child') then raise exception 'Child membership required' using errcode='42501';end if;
 perform 1 from public.family_members where family_id=p_family and user_id=u and role='child' for update;
 if not found then raise exception 'Child membership required';end if;
 select id into r from public.moymir_arcade_exchanges where family_id=p_family and child_id=u and status='pending';if r is not null then return r;end if;
 select epoch,carry into e,n from public.moymir_arcade_wallet where family_id=p_family and child_id=u;
 if not found then raise exception 'Not enough points';end if;
 n:=n+(select coalesce(sum(score),0) from public.moymir_arcade_runs where family_id=p_family and child_id=u and epoch=e);
 if n<20000 then raise exception 'Not enough points';end if;
 local_day:=(clock_timestamp() at time zone 'Europe/Madrid')::date;
 day_start:=local_day::timestamp at time zone 'Europe/Madrid';day_end:=(local_day+1)::timestamp at time zone 'Europe/Madrid';
 select coalesce(sum(coins),0) into spent from public.moymir_arcade_exchanges where family_id=p_family and child_id=u and status='approved' and reviewed_at>=day_start and reviewed_at<day_end;
 n:=least(n/2000,greatest(0,100-spent))*2000;
 if n<2000 then raise exception 'Daily arcade exchange limit reached';end if;
 insert into public.moymir_arcade_exchanges(family_id,child_id,epoch,points,points_per_coin) values(p_family,u,e,n,2000) returning id into r;return r;
end;$f$;
create or replace function public.moymir_arcade_review(p_family uuid,p_request uuid,p_approve boolean) returns text language plpgsql security definer set search_path='' as $f$
declare r public.moymir_arcade_exchanges%rowtype;e int;n bigint;spent bigint;day_start timestamptz;day_end timestamptz;local_day date;review_time timestamptz;
begin
 if auth.uid() is null or not public.has_family_role(p_family,'parent') then raise exception 'Parent membership required' using errcode='42501';end if;
 if p_approve is null then raise exception 'Decision required';end if;
 select * into r from public.moymir_arcade_exchanges where family_id=p_family and id=p_request;
 if not found then raise exception 'Request not found';end if;
 perform 1 from public.family_members where family_id=p_family and user_id=r.child_id and role='child' for update;
 if not found then raise exception 'Child membership required';end if;
 select * into r from public.moymir_arcade_exchanges where family_id=p_family and id=p_request for update;
 if r.status<>'pending' then return r.status;end if;
 review_time:=clock_timestamp();
 if p_approve then
 if r.points_per_coin<>2000 then raise exception 'Expired exchange rate';end if;
 local_day:=(review_time at time zone 'Europe/Madrid')::date;
 day_start:=local_day::timestamp at time zone 'Europe/Madrid';day_end:=(local_day+1)::timestamp at time zone 'Europe/Madrid';
 select coalesce(sum(coins),0) into spent from public.moymir_arcade_exchanges where family_id=p_family and child_id=r.child_id and status='approved' and reviewed_at>=day_start and reviewed_at<day_end;
 if spent+r.coins>100 then raise exception 'Daily arcade exchange limit reached';end if;
 select epoch,carry into e,n from public.moymir_arcade_wallet where family_id=p_family and child_id=r.child_id for update;
 if e is distinct from r.epoch then raise exception 'Expired request';end if;
 n:=n+(select coalesce(sum(score),0) from public.moymir_arcade_runs where family_id=p_family and child_id=r.child_id and epoch=e);
 if n<r.points then raise exception 'Exchange amount changed';end if;
 update public.moymir_arcade_wallet set epoch=epoch+1,carry=n-r.points where family_id=p_family and child_id=r.child_id;
 end if;
 update public.moymir_arcade_exchanges set status=case when p_approve then 'approved' else 'rejected' end,reviewed_at=review_time where id=r.id;
 return case when p_approve then 'approved' else 'rejected' end;
end;$f$;
create or replace function public.moymir_arcade_snapshot(p_family uuid,p_child uuid) returns jsonb language sql stable security invoker set search_path='' as $f$
 select jsonb_build_object('epoch',coalesce(w.epoch,0),'points',coalesce(w.carry,0)+(select coalesce(sum(r.score),0) from public.moymir_arcade_runs r where r.family_id=p_family and r.child_id=p_child and r.epoch=coalesce(w.epoch,0)),'pending',(select to_jsonb(e) from public.moymir_arcade_exchanges e where e.family_id=p_family and e.child_id=p_child and e.status='pending'),'last',(select to_jsonb(e) from public.moymir_arcade_exchanges e where e.family_id=p_family and e.child_id=p_child order by created_at desc limit 1),'pointsPerCoin',2000,'dailyLimit',100,'todayCoins',d.spent,'remainingToday',greatest(0,100-d.spent))
 from (select 1) a left join public.moymir_arcade_wallet w on w.family_id=p_family and w.child_id=p_child cross join lateral (select coalesce(sum(e.coins),0) as spent from public.moymir_arcade_exchanges e where e.family_id=p_family and e.child_id=p_child and e.status='approved' and (e.reviewed_at at time zone 'Europe/Madrid')::date=(now() at time zone 'Europe/Madrid')::date) d;
$f$;
do $patch$ declare d text;begin
 select pg_get_functiondef('public.moymir_family_overview(uuid,uuid)'::regprocedure) into d;
 if strpos(d,'sum(points/1000)')=0 then raise exception 'Overview changed';end if;
 execute replace(d,'sum(points/1000)','sum(coins)');
 select pg_get_functiondef('public.review_reward(uuid,boolean)'::regprocedure) into d;
 if strpos(d,'sum(points/1000)')=0 then raise exception 'Reward review changed';end if;
 execute replace(d,'sum(points/1000)','sum(coins)');
end;$patch$;
commit;
