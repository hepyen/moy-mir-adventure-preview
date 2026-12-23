begin;
-- Prevent old builds from starting sessions without a parent decision.
create or replace function public.moymir_playtime_start_now_v3(p_id uuid,p_family uuid,p_minutes integer,p_game text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin raise exception 'Нужно отправить запрос родителю. Обновите приложение.' using errcode='42501';end;$$;

alter table public.moymir_playtime_sessions add column if not exists used_minutes integer;
do $$ declare r record; begin
 for r in select conname,conrelid::regclass as rel from pg_constraint where contype='c' and
 ((conrelid='public.moymir_playtime_sessions'::regclass and pg_get_constraintdef(oid) like '%completion_late_points%')
 or (conrelid='public.behavior_points'::regclass and pg_get_constraintdef(oid) like '%playtime_session_id%amount%'))
 loop execute format('alter table %s drop constraint %I',r.rel,r.conname); end loop;
end$$;
alter table public.moymir_playtime_sessions add constraint playtime_late_points_v4 check(completion_late_points between 0 and 100 and completion_late_points%10=0);
alter table public.behavior_points add constraint behavior_points_amount_v4 check(
 (playtime_session_id is not null and chore_template_id is null and chore_date is null and amount between 10 and 100 and amount%10=0)
 or (playtime_session_id is null and chore_template_id is null and chore_date is null and amount in (5,10))
 or (playtime_session_id is null and chore_template_id is not null and chore_date is not null and amount between 1 and 1000));
alter table public.moymir_playtime_sessions add constraint playtime_used_minutes_v4 check(used_minutes is null or used_minutes between 0 and minutes);

create or replace function public.moymir_playtime_overview(p_family uuid,p_child uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare total integer;reserved integer;v_limit integer;v_used integer;
begin
 if not exists(select 1 from public.family_members m where m.family_id=p_family and m.user_id=auth.uid() and (m.role='parent' or m.role='child' and m.user_id=p_child)) or not exists(select 1 from public.family_members m where m.family_id=p_family and m.user_id=p_child and m.role='child') then raise exception 'Access denied' using errcode='42501';end if;
 select coalesce(sum(minutes),0) into total from public.moymir_playtime_credits where family_id=p_family and child_id=p_child;
 select coalesce(sum(coalesce(used_minutes,minutes)),0) into reserved from public.moymir_playtime_sessions where family_id=p_family and child_id=p_child and status in ('approved','active','finished');
 select daily_limit into v_limit from public.moymir_playtime_policy where family_id=p_family and child_id=p_child;
 select coalesce(sum(coalesce(used_minutes,minutes)),0) into v_used from public.moymir_playtime_sessions where family_id=p_family and child_id=p_child and status in ('active','finished') and (started_at at time zone 'Europe/Madrid')::date=(now() at time zone 'Europe/Madrid')::date;
 return jsonb_build_object('balance',greatest(0,total-reserved),'dailyLimit',coalesce(v_limit,30),'todayUsed',v_used);
end$$;

create or replace function public.moymir_guard_playtime_bank_cap() returns trigger language plpgsql security definer set search_path='' as $$
declare balance integer;
begin
 if new.source_reward_request is not null and exists(select 1 from public.moymir_playtime_credits where source_reward_request=new.source_reward_request) then return new; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.child_id::text||':play',0));
 select coalesce((select sum(minutes) from public.moymir_playtime_credits where family_id=new.family_id and child_id=new.child_id),0)-coalesce((select sum(case when status='active' and started_at is not null then least(minutes,greatest(0,ceil(extract(epoch from (coalesce(child_done_at,clock_timestamp())-started_at))/60)::int)) else coalesce(used_minutes,minutes) end) from public.moymir_playtime_sessions where family_id=new.family_id and child_id=new.child_id and status in ('approved','active','finished')),0) into balance;
 if greatest(0,balance)+new.minutes>120 then raise exception 'В копилке максимум 120 минут. Выберите меньший обмен.' using errcode='22023';end if;
 return new;
end$$;
revoke all on function public.moymir_guard_playtime_bank_cap() from public,anon,authenticated;
drop trigger if exists moymir_guard_playtime_bank_cap on public.moymir_playtime_credits;
create trigger moymir_guard_playtime_bank_cap before insert on public.moymir_playtime_credits for each row execute function public.moymir_guard_playtime_bank_cap();

create or replace function public.moymir_game_purchase_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare m integer; available bigint; reserved bigint; bank integer; waiting integer;
begin
 select game_minutes into m from public.rewards where id=new.reward_id and family_id=new.family_id;
 if m is null then return new;end if;
 if new.cost_snapshot<>m*2 then raise exception 'Недопустимая стоимость';end if;
 if TG_OP='INSERT' then
  if auth.uid() is distinct from new.child_id or not public.has_family_role(new.family_id,'child') or new.status<>'pending' then raise exception 'Только ребёнок' using errcode='42501';end if;
  perform 1 from public.family_members where family_id=new.family_id and user_id=new.child_id and role='child' for update;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.child_id::text||':play',0));
  available:=(public.moymir_family_overview(new.family_id,new.child_id)->>'balance')::bigint;
  select coalesce(sum(cost_snapshot),0) into reserved from public.reward_requests where family_id=new.family_id and child_id=new.child_id and status='pending';
  if available-reserved<new.cost_snapshot then raise exception 'Недостаточно доступных баллов' using errcode='22023';end if;
  select coalesce((select sum(minutes) from public.moymir_playtime_credits where family_id=new.family_id and child_id=new.child_id),0)-coalesce((select sum(case when status='active' and started_at is not null then least(minutes,greatest(0,ceil(extract(epoch from (coalesce(child_done_at,clock_timestamp())-started_at))/60)::int)) else coalesce(used_minutes,minutes) end) from public.moymir_playtime_sessions where family_id=new.family_id and child_id=new.child_id and status in ('approved','active','finished')),0) into bank;
  select coalesce(sum(r.game_minutes),0) into waiting from public.reward_requests q join public.rewards r on r.id=q.reward_id where q.family_id=new.family_id and q.child_id=new.child_id and q.status='pending';
  if greatest(0,bank)+waiting+m>120 then raise exception 'Копилка и ожидающие обмены не могут превышать 120 минут.' using errcode='22023';end if;
 elsif old.status='pending' and new.status='approved' then
  if auth.uid() is null or not public.has_family_role(new.family_id,'parent') then raise exception 'Только родитель' using errcode='42501';end if;
  insert into public.moymir_playtime_credits(family_id,child_id,minutes,granted_by,note,source_reward_request) values(new.family_id,new.child_id,m,auth.uid(),'Обмен баллов на игровое время',new.id) on conflict(source_reward_request) do nothing;
 end if;
 return new;
end$$;

create or replace function public.moymir_playtime_request_v4(p_id uuid,p_family uuid,p_minutes integer,p_game text)
returns uuid language plpgsql security definer set search_path='' as $$
declare c uuid:=auth.uid(); o jsonb; r public.moymir_playtime_sessions%rowtype;
begin
 if c is null or not public.has_family_role(p_family,'child') then raise exception 'Только ребёнок' using errcode='42501';end if;
 if p_id is null or p_minutes is null or p_minutes not between 1 and 120 or p_game is null or p_game not in ('PlayStation','Roblox') then raise exception 'Недопустимый запрос';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(c::text||':play',0));
 select * into r from public.moymir_playtime_sessions where id=p_id;
 if found then
  if r.family_id=p_family and r.child_id=c and r.minutes=p_minutes and r.game=p_game then return p_id;end if;
  raise exception 'Запрос уже существует';
 end if;
 if exists(select 1 from public.moymir_playtime_sessions where family_id=p_family and child_id=c and status in ('pending','active','approved')) then raise exception 'Сначала закончи предыдущий сеанс';end if;
 o:=public.moymir_playtime_overview(p_family,c);
 if p_minutes>(o->>'balance')::int or p_minutes+(o->>'todayUsed')::int>(o->>'dailyLimit')::int then raise exception 'Недостаточно минут или превышен дневной предел';end if;
 insert into public.moymir_playtime_sessions(id,family_id,child_id,minutes,status,game,auto_start) values(p_id,p_family,c,p_minutes,'pending',p_game,true);
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id) select p_family,m.user_id,'playtime_requested','Илья хочет поиграть',p_game||' · '||p_minutes||' мин. Одобри или отклони запрос.',p_id from public.family_members m where m.family_id=p_family and m.role='parent';
 return p_id;
end$$;
revoke all on function public.moymir_playtime_request_v4(uuid,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.moymir_playtime_request_v4(uuid,uuid,integer,text) to authenticated;
create or replace function public.moymir_playtime_request(p_family uuid,p_minutes integer) returns uuid language sql security definer set search_path='' as $$select public.moymir_playtime_request_v4(gen_random_uuid(),p_family,p_minutes,'PlayStation')$$;
create or replace function public.moymir_playtime_request_game(p_family uuid,p_minutes integer,p_game text) returns uuid language sql security definer set search_path='' as $$select public.moymir_playtime_request_v4(gen_random_uuid(),p_family,p_minutes,p_game)$$;
create or replace function public.moymir_playtime_request_v2(p_family uuid,p_minutes integer,p_game text) returns uuid language sql security definer set search_path='' as $$select public.moymir_playtime_request_v4(gen_random_uuid(),p_family,p_minutes,p_game)$$;

create or replace function public.moymir_playtime_decide(p_id uuid,p_minutes integer,p_start_tv boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.moymir_playtime_sessions%rowtype; o jsonb; started timestamptz;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or auth.uid() is null or not public.has_family_role(r.family_id,'parent') then raise exception 'Только родитель' using errcode='42501';end if;
 if r.status<>'pending' or p_minutes is null or p_minutes not between 1 and 120 or p_start_tv is null then raise exception 'Недопустимый запрос'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(r.child_id::text||':play',0));
 if exists(select 1 from public.moymir_playtime_sessions where family_id=r.family_id and child_id=r.child_id and id<>r.id and status in ('active','approved')) then raise exception 'Другой сеанс уже начат';end if;
 o:=public.moymir_playtime_overview(r.family_id,r.child_id);
 if p_minutes>(o->>'balance')::int or p_minutes+(o->>'todayUsed')::int>(o->>'dailyLimit')::int then raise exception 'Недостаточно минут или превышен дневной предел';end if;
 started:=clock_timestamp();
 update public.moymir_playtime_sessions set minutes=p_minutes,status='active',reviewed_by=auth.uid(),reviewed_at=started,started_at=started,tv_controlled=p_start_tv,auto_start=true,direct_start=true,penalty_enabled=true where id=r.id;
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id) values(r.family_id,r.child_id,'playtime_started','Папа разрешил играть',r.game||' · '||p_minutes||' мин. Таймер уже идёт.',r.id);
 return jsonb_build_object('id',r.id,'minutes',p_minutes,'started_at',started,'ends_at',started+p_minutes*interval '1 minute');
end$$;
create or replace function public.moymir_playtime_review(p_id uuid,p_approve boolean) returns text language plpgsql security definer set search_path='' as $$
declare r public.moymir_playtime_sessions%rowtype;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or auth.uid() is null or not public.has_family_role(r.family_id,'parent') then raise exception 'Только родитель' using errcode='42501';end if;
 if r.status<>'pending' or p_approve is null then raise exception 'Запрос уже рассмотрен';end if;
 if p_approve then perform public.moymir_playtime_decide(p_id,r.minutes,false);return 'approved';end if;
 update public.moymir_playtime_sessions set status='rejected',reviewed_by=auth.uid(),reviewed_at=now() where id=p_id;
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id) values(r.family_id,r.child_id,'playtime_review','Запрос отклонён','Папа пока не разрешил играть. Минуты остались в копилке.',r.id);
 return 'rejected';
end$$;

-- Use the server clock, not a timestamp supplied by the child.
create or replace function public.moymir_playtime_child_done_v2(p_id uuid,p_shown_ms bigint,p_confirmed_ms bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.moymir_playtime_sessions%rowtype; done timestamptz; pts integer;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or auth.uid() is distinct from r.child_id or not public.has_family_role(r.family_id,'child') then raise exception 'Только ребёнок' using errcode='42501';end if;
 if r.status<>'active' or r.started_at is null or r.reviewed_by is null or r.parent_done_at is not null then return jsonb_build_object('eligible',false);end if;
 if r.child_done_at is not null then return jsonb_build_object('eligible',true,'points',r.completion_late_points);end if;
 done:=clock_timestamp();pts:=least(100,10*greatest(0,floor(extract(epoch from (done-r.started_at-r.minutes*interval '1 minute'))/60)::int));
 update public.moymir_playtime_sessions set child_done_at=done,completion_late_points=pts where id=r.id;
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id) select r.family_id,m.user_id,'playtime_review','Илья говорит, что закончил','Подтверди, что игра действительно закрыта. Возможный штраф: '||pts||' баллов.',r.id from public.family_members m where m.family_id=r.family_id and m.role='parent';
 return jsonb_build_object('eligible',true,'points',pts);
end$$;
create or replace function public.moymir_playtime_parent_done_v2(p_id uuid) returns integer language plpgsql security definer set search_path='' as $$
declare r public.moymir_playtime_sessions%rowtype; consumed integer;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or auth.uid() is null or not public.has_family_role(r.family_id,'parent') then raise exception 'Только родитель' using errcode='42501';end if;
 if r.parent_done_at is not null then return r.completion_late_points;end if;
 if r.status<>'active' or r.child_done_at is null then raise exception 'Илья ещё не отметил окончание';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(r.child_id::text||':play',0));
 consumed:=least(r.minutes,greatest(0,ceil(extract(epoch from(r.child_done_at-r.started_at))/60)::int));
 if r.completion_late_points>0 then
 insert into public.behavior_points(family_id,child_id,reason,category,amount,created_by,playtime_session_id) values(r.family_id,r.child_id,'Просрочка окончания игры','agreement',r.completion_late_points,auth.uid(),r.id) on conflict(playtime_session_id) where playtime_session_id is not null do nothing;end if;
 update public.moymir_playtime_sessions set status='finished',parent_done_at=clock_timestamp(),used_minutes=consumed,closed_early=consumed<r.minutes where id=r.id;
 return r.completion_late_points;
end$$;
create or replace function public.moymir_playtime_parent_continue_v4(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare r public.moymir_playtime_sessions%rowtype;
begin
 select * into r from public.moymir_playtime_sessions where id=p_id for update;
 if not found or auth.uid() is null or not public.has_family_role(r.family_id,'parent') then raise exception 'Только родитель' using errcode='42501';end if;
 if r.status<>'active' or r.child_done_at is null then raise exception 'Нет запроса на завершение';end if;
 update public.moymir_playtime_sessions set child_done_at=null,completion_late_points=0 where id=r.id;
 return true;
end$$;
revoke all on function public.moymir_playtime_parent_continue_v4(uuid) from public,anon,authenticated;
grant execute on function public.moymir_playtime_parent_continue_v4(uuid) to authenticated;

create or replace function public.moymir_playtime_sync(p_family uuid,p_child uuid) returns jsonb language sql security definer set search_path='' as $$select public.moymir_playtime_overview(p_family,p_child)$$;

-- Server-side expiry alert, even when both phones are inactive.
create or replace function public.moymir_playtime_overdue_notify_v4() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(782314719);
 insert into public.family_notifications(family_id,recipient_id,kind,title,body,source_id)
 select s.family_id,m.user_id,'playtime_review','Игровое время превышено','Илья не подтвердил завершение игры вовремя. Проверь PlayStation.',s.id
 from public.moymir_playtime_sessions s join public.family_members m on m.family_id=s.family_id and m.role='parent'
 where s.status='active' and s.direct_start and s.started_at is not null and s.started_at+s.minutes*interval '1 minute'<clock_timestamp()
 and (s.child_done_at is null or s.child_done_at>s.started_at+s.minutes*interval '1 minute')
 and not exists(select 1 from public.family_notifications n where n.source_id=s.id and n.recipient_id=m.user_id and n.title='Игровое время превышено');
 get diagnostics n=row_count;return n;
end$$;
revoke all on function public.moymir_playtime_overdue_notify_v4() from public,anon,authenticated;
select cron.schedule('moymir-playtime-overdue-v4','* * * * *','select public.moymir_playtime_overdue_notify_v4()');
commit;
