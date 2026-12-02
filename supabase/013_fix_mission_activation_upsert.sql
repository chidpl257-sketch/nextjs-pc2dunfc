create or replace function public.release_current_act_content(p_room_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_act integer; v_status public.room_status; v_released_evidence integer:=0; v_assigned_evidence integer:=0; v_released_missions integer:=0; v_assigned_missions integer:=0; v_assigned_witnesses integer:=0;
begin
 if (select auth.uid()) is null then raise exception 'Sign in required.'; end if;
 select current_act,status into v_act,v_status from public.rooms where id=p_room_id for update;
 if v_act is null then raise exception 'Room not found.'; end if;
 if not private.is_room_gm(p_room_id) then raise exception 'Only the room GM can release act content.'; end if;
 if v_status not in ('active'::public.room_status,'paused'::public.room_status) then raise exception 'The game must be active or paused.'; end if;
 insert into public.room_evidence(room_id,evidence_id,released_at)
 select p_room_id,e.id,now() from public.evidence e where e.act=v_act and e.visibility<>'gm_only'
 on conflict(room_id,evidence_id) do update set released_at=coalesce(public.room_evidence.released_at,excluded.released_at);
 get diagnostics v_released_evidence=row_count;
 insert into public.player_evidence(room_id,evidence_id,member_id)
 select p_room_id,e.id,rm.id from public.evidence e join public.room_members rm on rm.room_id=p_room_id and rm.role='player'::public.member_role
 where e.act=v_act and (e.visibility='public' or (e.visibility='assigned' and e.assigned_character=rm.character_key))
 on conflict(room_id,evidence_id,member_id) do nothing;
 get diagnostics v_assigned_evidence=row_count;
 insert into public.room_missions(room_id,mission_id,released_at)
 select p_room_id,m.id,now() from public.missions m where m.act<=v_act and m.act_end>=v_act
 on conflict(room_id,mission_id) do update set released_at=coalesce(public.room_missions.released_at,excluded.released_at);
 get diagnostics v_released_missions=row_count;
 insert into public.player_missions(room_id,mission_id,member_id,status)
 select p_room_id,m.id,rm.id,
  case when (m.instructions_gm::jsonb->>'trigger') ilike 'Mở Hồi%' or (m.instructions_gm::jsonb->>'trigger') ilike 'Nhận ngay%' or (m.instructions_gm::jsonb->>'trigger') ilike 'Kích hoạt ngay%' then 'available'::public.mission_status else 'locked'::public.mission_status end
 from public.missions m join public.room_members rm on rm.room_id=p_room_id and rm.role='player'::public.member_role
 where m.act<=v_act and m.act_end>=v_act and (m.assigned_character is null or m.assigned_character=rm.character_key)
 on conflict(room_id,mission_id,member_id) do update
 set status=case when excluded.status='available'::public.mission_status and public.player_missions.status='locked'::public.mission_status then 'available'::public.mission_status else public.player_missions.status end;
 get diagnostics v_assigned_missions=row_count;
 insert into public.room_witness_statements(room_id,statement_id,released_at)
 select p_room_id,w.id,now() from public.witness_statements w where w.act=v_act and w.access<>'Quản trò'
 on conflict(room_id,statement_id) do update set released_at=coalesce(public.room_witness_statements.released_at,excluded.released_at);
 insert into public.player_witness_statements(room_id,statement_id,member_id)
 select p_room_id,w.id,rm.id from public.witness_statements w
 join public.room_members rm on rm.room_id=p_room_id and rm.role='player'::public.member_role
 where w.act=v_act and w.access<>'Quản trò' and (w.access='Công khai' or (w.access='Cá nhân' and w.assigned_character=rm.character_key))
 on conflict(room_id,statement_id,member_id) do nothing;
 get diagnostics v_assigned_witnesses=row_count;
 return jsonb_build_object('act',v_act,'room_evidence_added',v_released_evidence,'player_evidence_added',v_assigned_evidence,'room_missions_added',v_released_missions,'player_missions_added',v_assigned_missions,'player_witnesses_added',v_assigned_witnesses);
end; $$;
revoke all on function public.release_current_act_content(uuid) from public,anon;
grant execute on function public.release_current_act_content(uuid) to authenticated;
