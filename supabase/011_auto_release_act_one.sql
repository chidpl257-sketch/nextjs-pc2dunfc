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
 insert into public.room_evidence(room_id,evidence_id) select p_room_id,e.id from public.evidence e on conflict(room_id,evidence_id) do nothing;
 insert into public.room_missions(room_id,mission_id) select p_room_id,m.id from public.missions m on conflict(room_id,mission_id) do nothing;
 insert into public.room_witness_statements(room_id,statement_id) select p_room_id,w.id from public.witness_statements w on conflict(room_id,statement_id) do nothing;
 insert into public.player_missions(room_id,mission_id,member_id,status)
 select p_room_id,m.id,rm.id,'locked'::public.mission_status
 from public.room_members rm join public.missions m on
   (m.assigned_character=rm.character_key or (m.assigned_character is null and m.metadata->>'owner' in ('Tất cả','Cả nhóm')))
 where rm.room_id=p_room_id and rm.role='player'
 on conflict(room_id,mission_id,member_id) do nothing;
 update public.rooms set status='active',current_act=1 where id=p_room_id;
 update public.game_state set phase='act_1',updated_at=now() where room_id=p_room_id;
 perform public.release_current_act_content(p_room_id);
 return query select r.id,r.status,r.current_act,gs.phase from public.rooms r join public.game_state gs on gs.room_id=r.id where r.id=p_room_id;
end; $$;
revoke all on function public.start_room(uuid) from public,anon;
grant execute on function public.start_room(uuid) to authenticated;
