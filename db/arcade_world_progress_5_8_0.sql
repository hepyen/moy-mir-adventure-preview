begin;
do $patch$
declare d text;
begin
 select pg_get_functiondef('public.moymir_family_overview(uuid,uuid)'::regprocedure) into d;
 if strpos(d,'v_credit:=v_credit+(select coalesce(sum(coins),0) from public.moymir_arcade_exchanges')=0 or strpos(d,'''worldPoints'',v_positive+v_daily+v_geo+v_english,')=0 then raise exception 'Unexpected overview definition';end if;
 d:=replace(d,'v_credit bigint:=0;v_positive bigint:=0;v_daily bigint:=0;','v_credit bigint:=0;v_positive bigint:=0;v_daily bigint:=0;v_arcade bigint:=0;');
 d:=replace(d,'v_credit:=v_credit+(select coalesce(sum(coins),0) from public.moymir_arcade_exchanges where family_id=p_family and child_id=p_child and status=''approved'');','select coalesce(sum(coins),0) into v_arcade from public.moymir_arcade_exchanges where family_id=p_family and child_id=p_child and status=''approved''; v_credit:=v_credit+v_arcade;');
 d:=replace(d,'''worldPoints'',v_positive+v_daily+v_geo+v_english,','''worldPoints'',v_positive+v_daily+v_geo+v_english+v_arcade,''arcadeWorldPoints'',v_arcade,');
 if strpos(d,'+v_arcade,''arcadeWorldPoints''')=0 or strpos(d,'v_arcade bigint:=0')=0 then raise exception 'Patch validation failed';end if;
 execute d;
end;$patch$;
commit;
