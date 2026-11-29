begin;
alter table public.rewards add column if not exists game_minutes integer;
alter table public.rewards add constraint moymir_game_package_price check (game_minutes is null or (game_minutes in (10,20,30,40,60) and cost=game_minutes*4));
create unique index moymir_game_package_once on public.rewards(family_id,game_minutes) where game_minutes is not null;

create or replace function public.moymir_game_purchase_request(p_family uuid,p_minutes integer)
returns uuid language plpgsql security definer set search_path='' as $f$
declare rid uuid; creator uuid; uid uuid:=auth.uid(); available bigint; reserved bigint;
begin
 if uid is null or not public.has_family_role(p_family,'child') then raise exception 'Child only' using errcode='42501';end if;
 if p_minutes is null or p_minutes not in (10,20,30,40,60) then raise exception 'Invalid package' using errcode='22023';end if;
 perform 1 from public.family_members where family_id=p_family and user_id=uid and role='child' for update;
 if not found then raise exception 'Child membership required' using errcode='42501';end if;
 available:=(public.moymir_family_overview(p_family,uid)->>'balance')::bigint;
 select coalesce(sum(cost_snapshot),0) into reserved from public.reward_requests where family_id=p_family and child_id=uid and status='pending';
 if available-reserved<p_minutes*4 then raise exception 'Недостаточно доступных баллов' using errcode='22023';end if;
 select user_id into creator from public.family_members where family_id=p_family and role='parent' order by user_id limit 1;
 if creator is null then raise exception 'Parent missing' using errcode='42501';end if;
 insert into public.rewards(family_id,title,cost,created_by,game_minutes)
 values(p_family,'Игровое время: '||p_minutes||' мин',p_minutes*4,creator,p_minutes)
 on conflict(family_id,game_minutes) where game_minutes is not null do nothing;
 select id into rid from public.rewards where family_id=p_family and game_minutes=p_minutes and active;
 if rid is null then raise exception 'Покупка временно заблокирована' using errcode='22023';end if;
 return public.request_reward(rid);
end;$f$;
revoke all on function public.moymir_game_purchase_request(uuid,integer) from public,anon,authenticated;
grant execute on function public.moymir_game_purchase_request(uuid,integer) to authenticated;

create or replace function public.moymir_game_purchase_guard()
returns trigger language plpgsql security definer set search_path='' as $f$
declare m integer; available bigint; reserved bigint;
begin
 select game_minutes into m from public.rewards where id=new.reward_id and family_id=new.family_id;
 if m is null then return new;end if;
 if new.cost_snapshot<>m*4 then raise exception 'Invalid game package price' using errcode='22023';end if;
 if TG_OP='INSERT' then
  if auth.uid() is distinct from new.child_id or not public.has_family_role(new.family_id,'child') or new.status<>'pending' then raise exception 'Child only' using errcode='42501';end if;
  perform 1 from public.family_members where family_id=new.family_id and user_id=new.child_id and role='child' for update;
  available:=(public.moymir_family_overview(new.family_id,new.child_id)->>'balance')::bigint;
  select coalesce(sum(cost_snapshot),0) into reserved from public.reward_requests where family_id=new.family_id and child_id=new.child_id and status='pending';
  if available-reserved<new.cost_snapshot then raise exception 'Недостаточно доступных баллов' using errcode='22023';end if;
 elsif old.status='pending' and new.status='approved' then
  if auth.uid() is null or not public.has_family_role(new.family_id,'parent') then raise exception 'Parent only' using errcode='42501';end if;
  insert into public.moymir_playtime_credits(family_id,child_id,minutes,granted_by,note,source_reward_request)
  values(new.family_id,new.child_id,m,auth.uid(),'Обмен баллов на игровое время',new.id)
  on conflict(source_reward_request) do nothing;
 end if;
 return new;
end;$f$;
revoke all on function public.moymir_game_purchase_guard() from public,anon,authenticated;
create trigger moymir_game_purchase_guard before insert or update of status on public.reward_requests for each row execute function public.moymir_game_purchase_guard();

-- Keep the existing approval flow; use the canonical balance for game packages.
do $patch$
declare d text; old text:='if v_credit+v_daily+v_geo-v_debit-v_deducted<v_request.cost_snapshot then';
begin
 select pg_get_functiondef('public.review_reward(uuid,boolean)'::regprocedure) into d;
 if position(old in d)=0 then raise exception 'Unexpected review_reward definition';end if;
 d:=replace(d,old,'if (case when exists(select 1 from public.rewards where id=v_request.reward_id and game_minutes is not null) then (public.moymir_family_overview(v_request.family_id,v_request.child_id)->>''balance'')::bigint else v_credit+v_daily+v_geo-v_debit-v_deducted end)<v_request.cost_snapshot then');
 execute d;
end;$patch$;
commit;
