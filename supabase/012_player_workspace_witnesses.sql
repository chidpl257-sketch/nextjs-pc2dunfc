create or replace function public.get_my_player_workspace(p_room_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_member_id uuid; v_character_key text; v_role public.member_role; v_room_status public.room_status; v_current_act integer; v_result jsonb;
begin
 if (select auth.uid()) is null then raise exception 'You must sign in to open your player workspace.'; end if;
 select rm.id,rm.character_key,rm.role,r.status,r.current_act into v_member_id,v_character_key,v_role,v_room_status,v_current_act
 from public.room_members rm join public.rooms r on r.id=rm.room_id
 where rm.room_id=p_room_id and rm.user_id=(select auth.uid()) limit 1;
 if v_member_id is null then raise exception 'You are not a member of this room.'; end if;
 if v_role<>'player'::public.member_role then raise exception 'This workspace is only available to player accounts.'; end if;
 if v_character_key is null then raise exception 'Choose a character before opening your player workspace.'; end if;
 select jsonb_build_object(
  'room_id',p_room_id,'member_id',v_member_id,'character_key',v_character_key,'room_status',v_room_status,'current_act',v_current_act,
  'profile',(select jsonb_build_object('name',cp.name,'role_label',cp.role_label,'public_profile',cp.public_profile,'private_profile',cp.private_profile) from public.character_profiles cp where cp.character_key=v_character_key),
  'evidence',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'evidence_code',e.evidence_code,'title',e.title,'act',e.act,
    'content',jsonb_build_object('description',e.content->'description','type',e.content->'type','location',e.content->'location','hint',e.content->'hint'),
    'acquired_at',pe.acquired_at) order by e.act,e.evidence_code)
   from public.player_evidence pe join public.evidence e on e.id=pe.evidence_id
   where pe.room_id=p_room_id and pe.member_id=v_member_id and e.visibility<>'gm_only'),'[]'::jsonb),
  'witness_statements',coalesce((select jsonb_agg(jsonb_build_object('id',w.id,'code',w.statement_code,'title',w.title,'act',w.act,'speaker',w.speaker,'speaker_role',w.speaker_role,'time',w.statement_time,'text',w.statement_text,'links',w.links,'acquired_at',pws.acquired_at) order by w.act,w.statement_code)
   from public.player_witness_statements pws join public.witness_statements w on w.id=pws.statement_id
   where pws.room_id=p_room_id and pws.member_id=v_member_id and w.access<>'Quản trò'),'[]'::jsonb),
  'missions',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'mission_code',m.mission_code,'title',m.title,'act',m.act,'mission_type',m.mission_type,
    'description',m.description_player,'status',pm.status,'awarded_points',pm.awarded_points,'updated_at',pm.updated_at) order by m.act,m.mission_code)
   from public.player_missions pm join public.missions m on m.id=pm.mission_id
   where pm.room_id=p_room_id and pm.member_id=v_member_id and (m.assigned_character is null or m.assigned_character=v_character_key)),'[]'::jsonb)
 ) into v_result;
 return v_result;
end; $$;
revoke all on function public.get_my_player_workspace(uuid) from public,anon;
grant execute on function public.get_my_player_workspace(uuid) to authenticated;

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
 on conflict(room_id,mission_id,member_id) do nothing;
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
