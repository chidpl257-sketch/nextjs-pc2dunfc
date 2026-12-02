-- Atomic start validation for Gia Phả Máu.
-- A room can only start once exactly four distinct player characters are assigned.

create or replace function public.start_room(p_room_id uuid)
returns table(room_id uuid, status public.room_status, current_act integer, phase text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.room_status;
  v_player_count integer;
  v_assigned_count integer;
  v_distinct_count integer;
begin
  if (select auth.uid()) is null then
    raise exception 'You must sign in before starting the game.';
  end if;

  select r.status into v_status
  from public.rooms r
  where r.id = p_room_id
  for update;

  if v_status is null then
    raise exception 'Room was not found.';
  end if;

  if not private.is_room_gm(p_room_id) then
    raise exception 'Only the room GM can start the game.';
  end if;

  if v_status <> 'lobby'::public.room_status then
    raise exception 'This room is not in the lobby state.';
  end if;

  select
    count(*) filter (where rm.role = 'player'),
    count(*) filter (where rm.role = 'player' and rm.character_key is not null),
    count(distinct rm.character_key) filter (where rm.role = 'player')
  into v_player_count, v_assigned_count, v_distinct_count
  from public.room_members rm
  where rm.room_id = p_room_id;

  if v_player_count <> 4 or v_assigned_count <> 4 or v_distinct_count <> 4 then
    raise exception 'The game requires exactly four players, each assigned a different character.';
  end if;

  if exists (
    select 1 from (values ('minh'), ('an'), ('diep'), ('chau')) as required(character_key)
    where not exists (
      select 1 from public.room_members rm
      where rm.room_id = p_room_id
        and rm.role = 'player'
        and rm.character_key = required.character_key
    )
  ) then
    raise exception 'The four required characters are not fully assigned.';
  end if;

  update public.rooms
  set status = 'active', current_act = 1
  where id = p_room_id;

  update public.game_state
  set phase = 'act_1', updated_at = now()
  where room_id = p_room_id;

  return query
    select r.id, r.status, r.current_act, gs.phase
    from public.rooms r
    join public.game_state gs on gs.room_id = r.id
    where r.id = p_room_id;
end;
$$;

revoke all on function public.start_room(uuid) from public, anon;
grant execute on function public.start_room(uuid) to authenticated;
