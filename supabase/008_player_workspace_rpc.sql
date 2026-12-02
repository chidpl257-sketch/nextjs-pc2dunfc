-- Return only the authenticated player's own character and released player-facing content.
-- Base content tables remain inaccessible to browser roles; this RPC is the narrow read boundary.
create or replace function public.get_my_player_workspace(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_id uuid;
  v_character_key text;
  v_role public.member_role;
  v_room_status public.room_status;
  v_current_act integer;
  v_result jsonb;
begin
  if (select auth.uid()) is null then
    raise exception 'You must sign in to open your player workspace.';
  end if;

  select rm.id, rm.character_key, rm.role, r.status, r.current_act
    into v_member_id, v_character_key, v_role, v_room_status, v_current_act
  from public.room_members rm
  join public.rooms r on r.id = rm.room_id
  where rm.room_id = p_room_id
    and rm.user_id = (select auth.uid())
  limit 1;

  if v_member_id is null then
    raise exception 'You are not a member of this room.';
  end if;
  if v_role <> 'player'::public.member_role then
    raise exception 'This workspace is only available to player accounts.';
  end if;
  if v_character_key is null then
    raise exception 'Choose a character before opening your player workspace.';
  end if;

  select jsonb_build_object(
    'room_id', p_room_id,
    'member_id', v_member_id,
    'character_key', v_character_key,
    'room_status', v_room_status,
    'current_act', v_current_act,
    'evidence', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id,
        'evidence_code', e.evidence_code,
        'title', e.title,
        'act', e.act,
        'content', e.content,
        'acquired_at', pe.acquired_at
      ) order by e.act, e.evidence_code)
      from public.player_evidence pe
      join public.evidence e on e.id = pe.evidence_id
      where pe.room_id = p_room_id
        and pe.member_id = v_member_id
        and e.visibility <> 'gm_only'
    ), '[]'::jsonb),
    'missions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id,
        'mission_code', m.mission_code,
        'title', m.title,
        'act', m.act,
        'mission_type', m.mission_type,
        'description', m.description_player,
        'status', pm.status,
        'awarded_points', pm.awarded_points,
        'updated_at', pm.updated_at
      ) order by m.act, m.mission_code)
      from public.player_missions pm
      join public.missions m on m.id = pm.mission_id
      where pm.room_id = p_room_id
        and pm.member_id = v_member_id
        and (m.assigned_character is null or m.assigned_character = v_character_key)
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_my_player_workspace(uuid) from public, anon;
grant execute on function public.get_my_player_workspace(uuid) to authenticated;
