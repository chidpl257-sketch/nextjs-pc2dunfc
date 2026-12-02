-- Seed room-specific content atomically when GM starts a complete game.
create or replace function public.start_room(p_room_id uuid)
returns table(room_id uuid,status public.room_status,current_act integer,phase text)
language plpgsql security definer set search_path=''
as $$
declare v_status public.room_status; v_player_count integer; v_assigned_count integer; v_distinct_count integer;
begin
 if (select auth.uid()) is null then raise exception 'You must sign in before starting the game.'; end if;
 select r.status into v_status from public.rooms r where r.id=p_room_id for update;
 if v_status is null then raise exception 'Room was not found.'; end if;
 if not private.is_room_gm(p_room_id) then raise exception 'Only the room GM can start the game.'; end if;
 if v_status<>'lobby'::public.room_status then raise exception 'This room is not in the lobby state.'; end if;
 select count(*) filter(where rm.role='player'),count(*) filter(where rm.role='player' and rm.character_key is not null),count(distinct rm.character_key) filter(where rm.role='player')
 into v_player_count,v_assigned_count,v_distinct_count from public.room_members rm where rm.room_id=p_room_id;
 if v_player_count<>4 or v_assigned_count<>4 or v_distinct_count<>4 then raise exception 'The game requires exactly four players, each assigned a different character.'; end if;
 if exists(select 1 from (values('minh'),('an'),('diep'),('chau')) required(character_key) where not exists(select 1 from public.room_members rm where rm.room_id=p_room_id and rm.role='player' and rm.character_key=required.character_key)) then
   raise exception 'The four required characters are not fully assigned.';
 end if;

 insert into public.room_evidence(room_id,evidence_id)
 select p_room_id,e.id from public.evidence e on conflict(room_id,evidence_id) do nothing;
 insert into public.room_missions(room_id,mission_id)
 select p_room_id,m.id from public.missions m on conflict(room_id,mission_id) do nothing;
 insert into public.room_witness_statements(room_id,statement_id)
 select p_room_id,w.id from public.witness_statements w on conflict(room_id,statement_id) do nothing;

 insert into public.player_missions(room_id,mission_id,member_id,status)
 select p_room_id,m.id,rm.id,'locked'::public.mission_status
 from public.room_members rm
 join public.missions m on (
   m.assigned_character=rm.character_key
   or (m.assigned_character is null and m.metadata->>'owner' in ('Tất cả','Cả nhóm'))
 )
 where rm.room_id=p_room_id and rm.role='player'
 on conflict(room_id,mission_id,member_id) do nothing;

 update public.rooms set status='active',current_act=1 where id=p_room_id;
 update public.game_state set phase='act_1',updated_at=now() where room_id=p_room_id;
 return query select r.id,r.status,r.current_act,gs.phase from public.rooms r join public.game_state gs on gs.room_id=r.id where r.id=p_room_id;
end;
$$;
revoke all on function public.start_room(uuid) from public,anon;
grant execute on function public.start_room(uuid) to authenticated;

-- Player workspace includes only evidence released to the whole room or granted directly.
create or replace function public.get_my_player_workspace(p_room_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_member_id uuid; v_character_key text; v_role public.member_role; v_room_status public.room_status; v_current_act integer; v_result jsonb;
begin
 if (select auth.uid()) is null then raise exception 'You must sign in.'; end if;
 select rm.id,rm.character_key,rm.role,r.status,r.current_act into v_member_id,v_character_key,v_role,v_room_status,v_current_act
 from public.room_members rm join public.rooms r on r.id=rm.room_id
 where rm.room_id=p_room_id and rm.user_id=(select auth.uid()) limit 1;
 if v_member_id is null then raise exception 'You are not a member of this room.'; end if;
 if v_role<>'player'::public.member_role then raise exception 'Player workspace only.'; end if;
 if v_character_key is null then raise exception 'Choose a character first.'; end if;
 select jsonb_build_object(
 'room_id',p_room_id,'member_id',v_member_id,'character_key',v_character_key,'room_status',v_room_status,'current_act',v_current_act,
 'profile',(select jsonb_build_object('name',cp.name,'role_label',cp.role_label,'public_profile',cp.public_profile,'private_profile',cp.private_profile) from public.character_profiles cp where cp.character_key=v_character_key),
 'evidence',coalesce((
   select jsonb_agg(z.item order by z.act,z.code) from (
     select jsonb_build_object('id',e.id,'evidence_code',e.evidence_code,'title',e.title,'act',e.act,'content',e.content,'acquired_at',pe.acquired_at) item,e.act,e.evidence_code code
     from public.player_evidence pe join public.evidence e on e.id=pe.evidence_id
     where pe.room_id=p_room_id and pe.member_id=v_member_id and e.visibility<>'gm_only'
     union all
     select jsonb_build_object('id',e.id,'evidence_code',e.evidence_code,'title',e.title,'act',e.act,'content',e.content,'acquired_at',re.released_at) item,e.act,e.evidence_code code
     from public.room_evidence re join public.evidence e on e.id=re.evidence_id
     where re.room_id=p_room_id and re.released_at is not null and e.visibility='public'
       and not exists(select 1 from public.player_evidence pe where pe.room_id=p_room_id and pe.member_id=v_member_id and pe.evidence_id=e.id)
   ) z
 ),'[]'::jsonb),
 'missions',coalesce((
   select jsonb_agg(jsonb_build_object('id',m.id,'mission_code',m.mission_code,'title',m.title,'act',m.act,'mission_type',m.mission_type,'description',m.description_player,'status',pm.status,'awarded_points',pm.awarded_points,'updated_at',pm.updated_at,'points',m.max_points,'trigger',m.metadata->>'trigger','objective',m.metadata->>'objective') order by m.act,m.mission_code)
   from public.player_missions pm join public.missions m on m.id=pm.mission_id
   join public.room_missions rm on rm.room_id=pm.room_id and rm.mission_id=pm.mission_id and rm.released_at is not null
   where pm.room_id=p_room_id and pm.member_id=v_member_id and (m.assigned_character is null or m.assigned_character=v_character_key)
 ),'[]'::jsonb),
 'witness_statements',coalesce((
   select jsonb_agg(z.item order by z.act,z.code) from (
     select jsonb_build_object('id',w.id,'code',w.statement_code,'title',w.title,'act',w.act,'speaker',w.speaker,'speaker_role',w.speaker_role,'time',w.statement_time,'text',w.statement_text,'links',w.links,'acquired_at',rws.released_at) item,w.act,w.statement_code code
     from public.room_witness_statements rws join public.witness_statements w on w.id=rws.statement_id
     where rws.room_id=p_room_id and rws.released_at is not null and w.access='public'
     union all
     select jsonb_build_object('id',w.id,'code',w.statement_code,'title',w.title,'act',w.act,'speaker',w.speaker,'speaker_role',w.speaker_role,'time',w.statement_time,'text',w.statement_text,'links',w.links,'acquired_at',pws.acquired_at) item,w.act,w.statement_code code
     from public.player_witness_statements pws join public.witness_statements w on w.id=pws.statement_id
     where pws.room_id=p_room_id and pws.member_id=v_member_id
   ) z
 ),'[]'::jsonb)
 ) into v_result;
 return v_result;
end;
$$;
revoke all on function public.get_my_player_workspace(uuid) from public,anon;
grant execute on function public.get_my_player_workspace(uuid) to authenticated;
