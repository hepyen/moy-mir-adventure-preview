begin;
alter table public.moymir_playtime_sessions
 add column if not exists direct_start boolean not null default false;

CREATE OR REPLACE FUNCTION public.moymir_playtime_child_done_v2(p_id uuid, p_shown_ms bigint, p_confirmed_ms bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 update public.moymir_playtime_sessions set status=case when r.direct_start then 'active' else 'finished' end,child_done_at=clock_timestamp(),
   closed_early=(not r.direct_start and clock_timestamp()<v_end),completion_late_points=v_points where id=p_id;
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id)
   select r.family_id,f.user_id,'playtime_review','Игра закончена — подтверди',
   case when v_points>0 then 'Илья нажал «Я закончил». К списанию после подтверждения: '||v_points||' баллов.'
        else 'Илья нажал «Я закончил». Штрафа нет.' end,r.id
   from public.family_members f where f.family_id=r.family_id and f.role='parent';
 return jsonb_build_object('eligible',true,'points',v_points);
end $function$;

CREATE OR REPLACE FUNCTION public.moymir_playtime_finish(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.moymir_playtime_sessions%rowtype;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or not exists(select 1 from public.family_members where family_id=r.family_id and user_id=(select auth.uid()) and (role='parent' or role='child' and user_id=r.child_id)) then
   raise exception 'Family membership required' using errcode='42501';
 end if;
 if r.status='finished' then return true;end if;
 if r.direct_start then raise exception 'Отметьте «Я закончил» и дождитесь подтверждения родителя' using errcode='22023';end if;
 if r.tv_controlled and not public.has_family_role(r.family_id,'parent') then raise exception 'ТВ-сеанс завершает родитель или таймер' using errcode='42501';end if;
 if r.status<>'active' then raise exception 'Session not started' using errcode='22023';end if;
 update public.moymir_playtime_sessions set status='finished',
   closed_early=(clock_timestamp()<r.started_at+r.minutes*interval '1 minute') where id=p_id;
 return true;
end $function$;

CREATE OR REPLACE FUNCTION public.moymir_playtime_parent_done_v2(p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 update public.moymir_playtime_sessions set parent_done_at=clock_timestamp(),status='finished' where id=p_id;
 return r.completion_late_points;
end $function$;

CREATE OR REPLACE FUNCTION public.moymir_playtime_sync(p_family uuid, p_child uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not exists(select 1 from public.family_members fm where fm.family_id=p_family and fm.user_id=(select auth.uid()) and (fm.role='parent' or fm.role='child' and fm.user_id=p_child)) then raise exception 'Family authorization required' using errcode='42501';end if;
 update public.moymir_playtime_sessions set status='finished'
 where family_id=p_family and child_id=p_child and status='active'
 and not direct_start and started_at+minutes*interval '1 minute' <= now();
 return public.moymir_playtime_overview(p_family,p_child);
end $function$;


create function public.moymir_playtime_start_now_v3(p_id uuid,p_family uuid,p_minutes integer,p_game text)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare v_child uuid:=(select auth.uid()); o jsonb; r public.moymir_playtime_sessions%rowtype;
        v_started timestamptz; v_penalty boolean; v_child_name text;
begin
 if v_child is null or not exists(select 1 from public.family_members where family_id=p_family and user_id=v_child and role='child') then
   raise exception 'Child only' using errcode='42501';
 end if;
 if p_id is null or p_minutes is null or p_minutes not between 1 and 120 or p_game is null or p_game not in ('Roblox','PlayStation') then
   raise exception 'Выбери допустимое игровое время' using errcode='22023';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_child::text||':play',0));
 select * into r from public.moymir_playtime_sessions where id=p_id;
 if found then
   if r.family_id=p_family and r.child_id=v_child and r.direct_start and r.minutes=p_minutes and r.game=p_game then
     return jsonb_build_object('id',r.id,'started_at',r.started_at,'minutes',r.minutes,'penalty_enabled',r.penalty_enabled);
   end if;
   raise exception 'Запрос уже существует' using errcode='22023';
 end if;
 o:=public.moymir_playtime_sync(p_family,v_child);
 if exists(select 1 from public.moymir_playtime_sessions where family_id=p_family and child_id=v_child
   and status in ('pending','approved','active')) then
    raise exception 'Сначала нужно завершить предыдущий сеанс' using errcode='22023';
 end if;
 if p_minutes>coalesce((o->>'balance')::int,0) then raise exception 'В копилке недостаточно минут' using errcode='22023';end if;
 if p_minutes+coalesce((o->>'todayUsed')::int,0)>coalesce((o->>'dailyLimit')::int,30) then
   raise exception 'Превышен дневной предел' using errcode='22023';end if;
 v_started:=clock_timestamp();
 v_penalty:=coalesce((select p.penalty_enabled from public.moymir_playtime_policy p
                       where p.family_id=p_family and p.child_id=v_child),false);
 insert into public.moymir_playtime_sessions(id,family_id,child_id,minutes,status,started_at,game,auto_start,direct_start,penalty_enabled)
   values(p_id,p_family,v_child,p_minutes,'active',v_started,p_game,true,true,v_penalty);
 select left(nullif(btrim(display_name),''),65) into v_child_name from public.family_child_profiles where family_id=p_family and child_id=v_child;
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id)
   select p_family,f.user_id,'playtime_started',coalesce(v_child_name,'Ребёнок')||' запустил игровой таймер',
     p_game||' · '||p_minutes||' мин. Открой игровое время, чтобы посмотреть отсчёт.',p_id
   from public.family_members f where f.family_id=p_family and f.role='parent';
 return jsonb_build_object('id',p_id,'started_at',v_started,'minutes',p_minutes,'penalty_enabled',v_penalty);
end $f$;
revoke all on function public.moymir_playtime_start_now_v3(uuid,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.moymir_playtime_start_now_v3(uuid,uuid,integer,text) to authenticated;
commit;
