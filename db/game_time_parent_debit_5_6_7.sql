begin;
alter table public.moymir_playtime_sessions add column if not exists game text not null default 'PlayStation' check (game in ('PlayStation','Roblox'));
alter table public.moymir_playtime_sessions add column if not exists manual_debit boolean not null default false;
alter table public.moymir_playtime_sessions drop constraint moymir_playtime_sessions_minutes_check;
alter table public.moymir_playtime_sessions add constraint moymir_playtime_sessions_minutes_check check (minutes between 1 and case when manual_debit then 1440 else 60 end);
create or replace function public.moymir_playtime_request_game(p_family uuid,p_minutes integer,p_game text) returns uuid language plpgsql security definer set search_path='' as $f$
declare v_id uuid;
begin
 if auth.uid() is null or p_game is null or p_game not in ('PlayStation','Roblox') then raise exception 'Недопустимая игра' using errcode='22023';end if;
 v_id:=public.moymir_playtime_request(p_family,p_minutes);
 update public.moymir_playtime_sessions set game=p_game where id=v_id and child_id=auth.uid();
 return v_id;
end;$f$;
create or replace function public.moymir_playtime_debit(p_family uuid,p_child uuid,p_minutes integer,p_game text,p_id uuid) returns uuid language plpgsql security definer set search_path='' as $f$
declare o jsonb; old public.moymir_playtime_sessions%rowtype;
begin
 if auth.uid() is null or not exists(select 1 from public.family_members where family_id=p_family and user_id=auth.uid() and role='parent') or not exists(select 1 from public.family_members where family_id=p_family and user_id=p_child and role='child') then raise exception 'Только родитель' using errcode='42501';end if;
 if p_id is null or p_minutes is null or p_minutes not between 1 and 1440 or p_game is null or p_game not in ('Roblox','PlayStation') then raise exception 'Недопустимое время или игра' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_child::text||':play',0));
 select * into old from public.moymir_playtime_sessions where id=p_id;
 if found then
  if old.family_id=p_family and old.child_id=p_child and old.manual_debit and old.minutes=p_minutes and old.game=p_game and old.reviewed_by=auth.uid() then return p_id;end if;
  raise exception 'Операция уже существует' using errcode='22023';
 end if;
 o:=public.moymir_playtime_sync(p_family,p_child);
 if exists(select 1 from public.moymir_playtime_sessions where family_id=p_family and child_id=p_child and status in ('approved','active')) then raise exception 'Есть уже оплаченный сеанс. Сначала завершите его, чтобы не списывать время дважды.' using errcode='22023';end if;
 if p_minutes>(o->>'balance')::int then raise exception 'В копилке недостаточно минут' using errcode='22023';end if;
 insert into public.moymir_playtime_sessions(id,family_id,child_id,minutes,status,reviewed_by,reviewed_at,started_at,game,manual_debit) values(p_id,p_family,p_child,p_minutes,'finished',auth.uid(),now(),now(),p_game,true);
 return p_id;
end;$f$;
revoke all on function public.moymir_playtime_debit(uuid,uuid,integer,text,uuid),public.moymir_playtime_request_game(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.moymir_playtime_debit(uuid,uuid,integer,text,uuid),public.moymir_playtime_request_game(uuid,integer,text) to authenticated;
commit;
