-- Character assignment foundation for Gia Phả Máu.
-- Only the room GM can assign a character, and only while the room is in lobby.

alter table public.room_members
  drop constraint if exists room_members_character_key_check;

alter table public.room_members
  add constraint room_members_character_key_check
  check (character_key is null or character_key in ('minh', 'an', 'diep', 'chau'));

create unique index if not exists room_members_unique_character_per_room
  on public.room_members (room_id, character_key)
  where character_key is not null;

create or replace function public.assign_room_character(
  p_room_id uuid,
  p_member_id uuid,
  p_character_key text
)
returns table(member_id uuid, character_key text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.room_status;
  v_member_role public.member_role;
begin
  if (select auth.uid()) is null then
    raise exception 'You must sign in before assigning characters.';
  end if;

  if p_character_key not in ('minh', 'an', 'diep', 'chau') then
    raise exception 'Unknown character.';
  end if;

  -- Serialize assignments for a room and prevent assignment after game start.
  select r.status into v_status
  from public.rooms r
  where r.id = p_room_id
  for update;

  if v_status is null then
    raise exception 'Room was not found.';
  end if;

  if not private.is_room_gm(p_room_id) then
    raise exception 'Only the room GM can assign characters.';
  end if;

  if v_status <> 'lobby'::public.room_status then
    raise exception 'Characters can only be assigned while the room is in lobby.';
  end if;

  select rm.role into v_member_role
  from public.room_members rm
  where rm.id = p_member_id and rm.room_id = p_room_id
  for update;

  if v_member_role is null then
    raise exception 'Player was not found in this room.';
  end if;

  if v_member_role <> 'player'::public.member_role then
    raise exception 'A character can only be assigned to a player.';
  end if;

  update public.room_members
  set character_key = p_character_key
  where id = p_member_id and room_id = p_room_id;

  return query
    select rm.id, rm.character_key
    from public.room_members rm
    where rm.id = p_member_id and rm.room_id = p_room_id;
end;
$$;

revoke all on function public.assign_room_character(uuid, uuid, text) from public, anon;
grant execute on function public.assign_room_character(uuid, uuid, text) to authenticated;
