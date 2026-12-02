-- Browser lobby reads are protected by the room-membership RLS policies.
-- Grant table-level SELECT so those policies can actually be evaluated.
grant select on table public.rooms, public.room_members, public.game_state to authenticated;
