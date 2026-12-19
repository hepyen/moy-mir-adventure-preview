begin;
alter table public.moymir_playtime_policy add column if not exists penalty_enabled boolean not null default false;
alter table public.moymir_playtime_sessions
  add column if not exists auto_start boolean not null default false,
  add column if not exists penalty_enabled boolean not null default false,
  add column if not exists closed_early boolean not null default false,
  add column if not exists child_done_at timestamptz,
  add column if not exists parent_done_at timestamptz,
  add column if not exists completion_late_points integer not null default 0
    check(completion_late_points in (0,20,40,60,80,100));
alter table public.moymir_playtime_sessions drop constraint moymir_playtime_sessions_minutes_check;
alter table public.moymir_playtime_sessions add constraint moymir_playtime_sessions_minutes_check
  check(minutes between 1 and case when manual_debit then 1440 else 120 end);

alter table public.behavior_points add column if not exists playtime_session_id uuid
  references public.moymir_playtime_sessions(id) on delete cascade;
create unique index if not exists behavior_points_one_playtime_penalty
  on public.behavior_points(playtime_session_id) where playtime_session_id is not null;
alter table public.behavior_points drop constraint behavior_points_amount_check;
alter table public.behavior_points add constraint behavior_points_amount_check check (
  (playtime_session_id is not null and chore_template_id is null and chore_date is null and amount in (20,40,60,80,100)) or
  (playtime_session_id is null and chore_template_id is null and chore_date is null and amount in (5,10)) or
  (playtime_session_id is null and chore_template_id is not null and chore_date is not null and amount between 1 and 1000)
);

create or replace function public.moymir_playtime_request(p_family uuid,p_minutes integer)
returns uuid language plpgsql security definer set search_path='' as $f$
declare v_child uuid:=(select auth.uid()); v_id uuid; o jsonb;
begin
 if v_child is null or not exists(select 1 from public.family_members where family_id=p_family and user_id=v_child and role='child') then
   raise exception 'Child only' using errcode='42501';
 end if;
 if p_minutes is null or p_minutes not between 1 and 120 then raise exception 'Invalid session' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_child::text||':play',0));
 if exists(select 1 from public.moymir_playtime_sessions where child_id=v_child and status in ('pending','approved','active')) then
   raise exception 'Сначала закончи предыдущий сеанс' using errcode='22023';
 end if;
 o:=public.moymir_playtime_overview(p_family,v_child);
 if p_minutes>(o->>'balance')::int then raise exception 'В копилке недостаточно минут' using errcode='22023';end if;
 if p_minutes+coalesce((o->>'todayUsed')::int,0)>coalesce((o->>'dailyLimit')::int,30) then
   raise exception 'Превышен дневной предел' using errcode='22023';
 end if;
 insert into public.moymir_playtime_sessions(family_id,child_id,minutes) values(p_family,v_child,p_minutes) returning id into v_id;
 return v_id;
end $f$;

create function public.moymir_playtime_request_v2(p_family uuid,p_minutes integer,p_game text)
returns uuid language plpgsql security definer set search_path='' as $f$
declare v_id uuid;
begin
 v_id:=public.moymir_playtime_request_game(p_family,p_minutes,p_game);
 update public.moymir_playtime_sessions set auto_start=true
   where id=v_id and family_id=p_family and child_id=(select auth.uid()) and status='pending';
 if not found then raise exception 'Child only' using errcode='42501';end if;
 return v_id;
end $f$;

create or replace function public.moymir_playtime_decide(p_id uuid,p_minutes integer,p_start_tv boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare r public.moymir_playtime_sessions%rowtype; o jsonb; started timestamptz;
begin
 if auth.uid() is null or p_start_tv is null then raise exception 'Parent only' using errcode='42501';end if;
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or not public.has_family_role(r.family_id,'parent') then raise exception 'Parent only' using errcode='42501';end if;
 if r.status<>'pending' or p_minutes is null or p_minutes not between 1 and 120 then
   raise exception 'Недопустимое время или запрос уже рассмотрен' using errcode='22023';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(r.child_id::text||':play',0));
 o:=public.moymir_playtime_overview(r.family_id,r.child_id);
 if p_minutes>(o->>'balance')::int or p_minutes+coalesce((o->>'todayUsed')::int,0)>coalesce((o->>'dailyLimit')::int,30) then
   raise exception 'Недостаточно минут или превышен дневной предел' using errcode='22023';
 end if;
 if p_start_tv or r.auto_start then started:=clock_timestamp();end if;
 update public.moymir_playtime_sessions set minutes=p_minutes,status=case when started is not null then 'active' else 'approved' end,
   reviewed_by=auth.uid(),reviewed_at=now(),started_at=started,tv_controlled=p_start_tv,
   penalty_enabled=(r.auto_start and not p_start_tv and coalesce((select p.penalty_enabled
     from public.moymir_playtime_policy p where p.family_id=r.family_id and p.child_id=r.child_id),false)) where id=p_id;
 return jsonb_build_object('id',p_id,'minutes',p_minutes,'started_at',started,'ends_at',started+p_minutes*interval '1 minute');
end $f$;

create or replace function public.moymir_playtime_finish(p_id uuid)
returns boolean language plpgsql security definer set search_path='' as $f$
declare r public.moymir_playtime_sessions%rowtype;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or not exists(select 1 from public.family_members where family_id=r.family_id and user_id=(select auth.uid()) and (role='parent' or role='child' and user_id=r.child_id)) then
   raise exception 'Family membership required' using errcode='42501';
 end if;
 if r.status='finished' then return true;end if;
 if r.tv_controlled and not public.has_family_role(r.family_id,'parent') then raise exception 'ТВ-сеанс завершает родитель или таймер' using errcode='42501';end if;
 if r.status<>'active' then raise exception 'Session not started' using errcode='22023';end if;
 update public.moymir_playtime_sessions set status='finished',
   closed_early=(clock_timestamp()<r.started_at+r.minutes*interval '1 minute') where id=p_id;
 return true;
end $f$;

create function public.moymir_playtime_child_done_v2(p_id uuid,p_shown_ms bigint,p_confirmed_ms bigint)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare r public.moymir_playtime_sessions%rowtype; v_end timestamptz; v_shown timestamptz; v_done timestamptz; v_points integer:=0;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or (select auth.uid()) is distinct from r.child_id or not exists(
   select 1 from public.family_members where family_id=r.family_id and user_id=r.child_id and role='child'
 ) then raise exception 'Child only' using errcode='42501';end if;
 if not r.auto_start or r.tv_controlled or r.closed_early or r.started_at is null or r.status not in ('active','finished') then
   return jsonb_build_object('eligible',false);
 end if;
 if r.child_done_at is not null then return jsonb_build_object('eligible',true,'points',r.completion_late_points);end if;
 v_end:=r.started_at+r.minutes*interval '1 minute';
 if p_confirmed_ms is null or p_shown_ms is null
   or p_shown_ms not between 1700000000000 and 4300000000000
   or p_confirmed_ms not between p_shown_ms and 4300000000000 then
    raise exception 'Недопустимое подтверждение' using errcode='22023';
 end if;
 v_shown:=to_timestamp(p_shown_ms/1000.0);
 v_done:=to_timestamp(p_confirmed_ms/1000.0);
 if r.penalty_enabled and v_shown>=v_end-interval '2 seconds' and v_shown<=v_end+interval '2 minutes' and v_done<=clock_timestamp()+interval '10 seconds' then
   v_points:=least(100,20*floor(extract(epoch from (v_done-v_shown))/60)::integer);
 end if;
 update public.moymir_playtime_sessions set status='finished',child_done_at=clock_timestamp(),
   closed_early=(clock_timestamp()<v_end),completion_late_points=v_points where id=p_id;
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id)
   select r.family_id,f.user_id,'playtime_review','Игра закончена — подтверди',
   case when v_points>0 then 'Илья нажал «Я закончил». К списанию после подтверждения: '||v_points||' баллов.'
        else 'Илья нажал «Я закончил». Штрафа нет.' end,r.id
   from public.family_members f where f.family_id=r.family_id and f.role='parent';
 return jsonb_build_object('eligible',true,'points',v_points);
end $f$;

create function public.moymir_playtime_parent_done_v2(p_id uuid)
returns integer language plpgsql security definer set search_path='' as $f$
declare r public.moymir_playtime_sessions%rowtype;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or auth.uid() is null or not public.has_family_role(r.family_id,'parent') then
   raise exception 'Parent only' using errcode='42501';
 end if;
 if r.child_done_at is null then raise exception 'Илья ещё не подтвердил окончание' using errcode='22023';end if;
 if r.parent_done_at is not null then return r.completion_late_points;end if;
 if r.completion_late_points>0 then
   insert into public.behavior_points(family_id,child_id,reason,category,amount,created_by,playtime_session_id)
   values(r.family_id,r.child_id,'Просрочка подтверждения окончания игры','agreement',r.completion_late_points,auth.uid(),r.id)
   on conflict(playtime_session_id) where playtime_session_id is not null do nothing;
 end if;
 update public.moymir_playtime_sessions set parent_done_at=clock_timestamp() where id=p_id;
 return r.completion_late_points;
end $f$;
create function public.moymir_playtime_penalty_setting_v2(p_family uuid,p_child uuid,p_enabled boolean default null)
returns boolean language plpgsql security definer set search_path='' as $f$
begin
 if auth.uid() is null or not public.has_family_role(p_family,'parent') or not exists(
   select 1 from public.family_members where family_id=p_family and user_id=p_child and role='child'
 ) then raise exception 'Parent only' using errcode='42501';end if;
 if p_enabled is not null then
   insert into public.moymir_playtime_policy(family_id,child_id,penalty_enabled)
     values(p_family,p_child,p_enabled)
     on conflict(family_id,child_id) do update set penalty_enabled=excluded.penalty_enabled,updated_at=now();
 end if;
 return coalesce((select penalty_enabled from public.moymir_playtime_policy where family_id=p_family and child_id=p_child),false);
end $f$;
revoke all on function public.moymir_playtime_request_v2(uuid,integer,text),
  public.moymir_playtime_child_done_v2(uuid,bigint,bigint),public.moymir_playtime_parent_done_v2(uuid),
  public.moymir_playtime_penalty_setting_v2(uuid,uuid,boolean)
  from public,anon,authenticated;
grant execute on function public.moymir_playtime_request_v2(uuid,integer,text),
  public.moymir_playtime_child_done_v2(uuid,bigint,bigint),public.moymir_playtime_parent_done_v2(uuid),
  public.moymir_playtime_penalty_setting_v2(uuid,uuid,boolean)
  to authenticated;
commit;
