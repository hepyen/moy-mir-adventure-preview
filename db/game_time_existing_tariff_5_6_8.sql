begin;
do $p$
declare d text;
begin
 if exists(select 1 from public.rewards where game_minutes is not null) then raise exception 'Packages already exist; refusing price change';end if;
 alter table public.rewards drop constraint moymir_game_package_price;
 alter table public.rewards add constraint moymir_game_package_price check (game_minutes is null or (game_minutes in (10,20,30,40,60) and cost=game_minutes*2));
 select pg_get_functiondef('public.moymir_game_purchase_request(uuid,integer)'::regprocedure) into d;
 if position('p_minutes*4' in d)=0 then raise exception 'Unexpected purchase function';end if;
 execute replace(d,'p_minutes*4','p_minutes*2');
 select pg_get_functiondef('public.moymir_game_purchase_guard()'::regprocedure) into d;
 if position('m*4' in d)=0 then raise exception 'Unexpected guard function';end if;
 execute replace(d,'m*4','m*2');
end;$p$;
commit;
