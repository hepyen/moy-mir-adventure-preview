begin;
alter table public.moymir_arcade_runs add column raw_score integer not null default 0, add column raw_base integer not null default 0;
update public.moymir_arcade_runs set raw_score=score,raw_base=score;
alter table public.moymir_arcade_runs drop constraint moymir_arcade_runs_score_check;
alter table public.moymir_arcade_runs add constraint moymir_arcade_runs_score_check check(score between 0 and 150000);
alter table public.moymir_arcade_runs add constraint arcade_raw_score_check check(raw_base>=0 and raw_score>=raw_base and raw_score<=150000);
create or replace function public.moymir_arcade_submit(p_family uuid,p_epoch int,p_id uuid,p_game text,p_score int) returns text language plpgsql security definer set search_path='' as $f$
declare u uuid:=auth.uid();e int;
begin
 if u is null or not public.has_family_role(p_family,'child') then raise exception 'Child membership required' using errcode='42501';end if;
 if p_score is null or p_score not between 1 and 150000 or p_game is null or p_game not in ('runner','maze','orbit','repair','memory') or p_id is null or p_epoch is null then raise exception 'Invalid arcade score';end if;
 perform 1 from public.family_members where family_id=p_family and user_id=u and role='child' for update;
 if not found then raise exception 'Child membership required';end if;
 insert into public.moymir_arcade_wallet(family_id,child_id) values(p_family,u) on conflict do nothing;
 select epoch into e from public.moymir_arcade_wallet where family_id=p_family and child_id=u;
 if e<>p_epoch then return 'old_epoch';end if;
 if exists(select 1 from public.moymir_arcade_exchanges where family_id=p_family and child_id=u and status='pending') then return 'pending';end if;
 insert into public.moymir_arcade_runs(family_id,child_id,id,epoch,game,score,raw_score,raw_base) values(p_family,u,p_id,e,p_game,p_score/10,p_score,0)
 on conflict(family_id,child_id,id) do update set
 score=public.moymir_arcade_runs.score+(greatest(public.moymir_arcade_runs.raw_score,excluded.raw_score)-public.moymir_arcade_runs.raw_base)/10-(public.moymir_arcade_runs.raw_score-public.moymir_arcade_runs.raw_base)/10,
 raw_score=greatest(public.moymir_arcade_runs.raw_score,excluded.raw_score),updated_at=now()
 where public.moymir_arcade_runs.epoch=excluded.epoch and public.moymir_arcade_runs.game=excluded.game;
 return 'ok';
end;$f$;
commit;
