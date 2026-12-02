create or replace function public.gm_release_act_content(p_room_id uuid,p_act integer)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_status public.room_status; v_current_act integer; v_evidence integer:=0; v_missions integer:=0; v_witnesses integer:=0;
begin
 if (select auth.uid()) is null then raise exception 'Sign in required.'; end if;
 if p_act not between 1 and 5 then raise exception 'Act must be between 1 and 5.'; end if;
 select r.status,r.current_act into v_status,v_current_act from public.rooms r where r.id=p_room_id for update;
 if v_status is null then raise exception 'Room not found.'; end if;
 if not private.is_room_gm(p_room_id) then raise exception 'Only the GM can release content.'; end if;
 if v_status<>'active'::public.room_status then raise exception 'The game must be active.'; end if;
 if p_act<>v_current_act then raise exception 'Only content for the current act can be released.'; end if;
 update public.room_evidence re set released_at=coalesce(re.released_at,now()) from public.evidence e where re.room_id=p_room_id and re.evidence_id=e.id and e.act=p_act and e.visibility='public' and re.released_at is null;
 get diagnostics v_evidence=row_count;
 update public.room_missions rm set released_at=coalesce(rm.released_at,now()) from public.missions m where rm.room_id=p_room_id and rm.mission_id=m.id and m.act=p_act and rm.released_at is null and exists(select 1 from public.player_missions pm where pm.room_id=p_room_id and pm.mission_id=m.id);
 get diagnostics v_missions=row_count;
 update public.player_missions pm set status='available'::public.mission_status,updated_at=now() from public.missions m where pm.room_id=p_room_id and pm.mission_id=m.id and m.act=p_act and pm.status='locked' and exists(select 1 from public.room_missions rm where rm.room_id=p_room_id and rm.mission_id=m.id and rm.released_at is not null);
 update public.room_witness_statements rws set released_at=coalesce(rws.released_at,now()) from public.witness_statements w where rws.room_id=p_room_id and rws.statement_id=w.id and w.act=p_act and w.access='public' and rws.released_at is null;
 get diagnostics v_witnesses=row_count;
 return jsonb_build_object('room_id',p_room_id,'act',p_act,'evidence_released',v_evidence,'mission_groups_released',v_missions,'witnesses_released',v_witnesses);
end; $$;
revoke all on function public.gm_release_act_content(uuid,integer) from public,anon;
grant execute on function public.gm_release_act_content(uuid,integer) to authenticated;

create or replace function public.gm_grant_evidence(p_room_id uuid,p_member_id uuid,p_evidence_code text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_evidence_id uuid; v_visibility text; v_assigned text; v_character text; v_role public.member_role;
begin
 if (select auth.uid()) is null then raise exception 'Sign in required.'; end if;
 if not private.is_room_gm(p_room_id) then raise exception 'Only the GM can grant evidence.'; end if;
 select e.id,e.visibility,e.assigned_character into v_evidence_id,v_visibility,v_assigned from public.evidence e where e.evidence_code=p_evidence_code;
 if v_evidence_id is null then raise exception 'Evidence code not found.'; end if;
 if v_visibility='gm_only' then raise exception 'GM-only material cannot be granted to players.'; end if;
 select rm.character_key,rm.role into v_character,v_role from public.room_members rm where rm.id=p_member_id and rm.room_id=p_room_id;
 if v_role is distinct from 'player'::public.member_role then raise exception 'Target must be a player in this room.'; end if;
 if v_assigned is not null and v_assigned<>v_character then raise exception 'This evidence belongs to a different character.'; end if;
 insert into public.player_evidence(room_id,evidence_id,member_id) values(p_room_id,v_evidence_id,p_member_id) on conflict(room_id,evidence_id,member_id) do nothing;
 return v_evidence_id;
end; $$;
revoke all on function public.gm_grant_evidence(uuid,uuid,text) from public,anon;
grant execute on function public.gm_grant_evidence(uuid,uuid,text) to authenticated;

create or replace function public.gm_assign_mission(p_room_id uuid,p_member_id uuid,p_mission_code text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_mission_id uuid; v_assigned text; v_character text; v_role public.member_role;
begin
 if (select auth.uid()) is null then raise exception 'Sign in required.'; end if;
 if not private.is_room_gm(p_room_id) then raise exception 'Only the GM can assign missions.'; end if;
 select m.id,m.assigned_character into v_mission_id,v_assigned from public.missions m where m.mission_code=p_mission_code;
 if v_mission_id is null then raise exception 'Mission code not found.'; end if;
 select rm.character_key,rm.role into v_character,v_role from public.room_members rm where rm.id=p_member_id and rm.room_id=p_room_id;
 if v_role is distinct from 'player'::public.member_role then raise exception 'Target must be a player in this room.'; end if;
 if v_assigned is not null and v_assigned<>v_character then raise exception 'This mission belongs to a different character.'; end if;
 insert into public.room_missions(room_id,mission_id,released_at) values(p_room_id,v_mission_id,now()) on conflict(room_id,mission_id) do update set released_at=coalesce(public.room_missions.released_at,now());
 insert into public.player_missions(room_id,mission_id,member_id,status) values(p_room_id,v_mission_id,p_member_id,'available'::public.mission_status) on conflict(room_id,mission_id,member_id) do update set status='available'::public.mission_status,updated_at=now();
 return v_mission_id;
end; $$;
revoke all on function public.gm_assign_mission(uuid,uuid,text) from public,anon;
grant execute on function public.gm_assign_mission(uuid,uuid,text) to authenticated;