-- Allow each player to choose their own character during the lobby.
-- Room locking serializes choices; the unique room/character index prevents collisions.

create or replace function public.select_own_character(
  p_room_id uuid,
  p_character_key text
)
returns table(member_id uuid, character_key text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.room_status;
  v_member_id uuid;
  v_role public.member_role;
begin
  if (select auth.uid()) is null then
    raise exception 'You must sign in before choosing a character.';
  end if;

  if p_character_key not in ('minh', 'an', 'diep', 'chau') then
    raise exception 'Unknown character.';
  end if;

  select r.status into v_status
  from public.rooms r
  where r.id = p_room_id
  for update;

  if v_status is null then
    raise exception 'Room was not found.';
  end if;

  if v_status <> 'lobby'::public.room_status then
    raise exception 'Characters can only be chosen while the room is in lobby.';
  end if;

  select rm.id, rm.role into v_member_id, v_role
  from public.room_members rm
  where rm.room_id = p_room_id
    and rm.user_id = (select auth.uid())
  for update;

  if v_member_id is null or v_role <> 'player'::public.member_role then
    raise exception 'Only a player in this room can choose a character.';
  end if;

  if exists (
    select 1 from public.room_members rm
    where rm.room_id = p_room_id
      and rm.character_key = p_character_key
      and rm.id <> v_member_id
  ) then
    raise exception 'This character has already been chosen by another player.';
  end if;

  update public.room_members rm
  set character_key = p_character_key
  where rm.id = v_member_id;

  return query select v_member_id, p_character_key;
end;
$$;

revoke all on function public.select_own_character(uuid, text) from public, anon;
grant execute on function public.select_own_character(uuid, text) to authenticated;
