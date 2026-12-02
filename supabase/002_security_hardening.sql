-- Security hardening: move RLS helper functions out of the exposed public schema.
-- The public create_room/join_room RPCs remain available; they validate auth.uid()
-- and are required by the current lobby flow.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_room_member(target_room uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.room_members rm
    where rm.room_id = target_room
      and rm.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_room_gm(target_room uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.room_members rm
    where rm.room_id = target_room
      and rm.user_id = (select auth.uid())
      and rm.role = 'gm'::public.member_role
  );
$$;

create or replace function private.is_own_room_member(
  target_member uuid,
  target_room uuid,
  required_role public.member_role default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.room_members rm
    where rm.id = target_member
      and rm.room_id = target_room
      and rm.user_id = (select auth.uid())
      and (required_role is null or rm.role = required_role)
  );
$$;

revoke all on function private.is_room_member(uuid) from public, anon;
revoke all on function private.is_room_gm(uuid) from public, anon;
revoke all on function private.is_own_room_member(uuid, uuid, public.member_role) from public, anon;
grant execute on function private.is_room_member(uuid) to authenticated;
grant execute on function private.is_room_gm(uuid) to authenticated;
grant execute on function private.is_own_room_member(uuid, uuid, public.member_role) to authenticated;

-- Replace every current policy that relied on public helper functions.
drop policy if exists rooms_member_read on public.rooms;
create policy rooms_member_read on public.rooms
for select to authenticated
using (private.is_room_member(id));

drop policy if exists rooms_gm_update on public.rooms;
create policy rooms_gm_update on public.rooms
for update to authenticated
using (private.is_room_gm(id))
with check (private.is_room_gm(id));

drop policy if exists roster_member_read on public.room_members;
create policy roster_member_read on public.room_members
for select to authenticated
using (private.is_room_member(room_id));

drop policy if exists game_state_member_read on public.game_state;
create policy game_state_member_read on public.game_state
for select to authenticated
using (private.is_room_member(room_id));

drop policy if exists game_state_gm_update on public.game_state;
create policy game_state_gm_update on public.game_state
for update to authenticated
using (private.is_room_gm(room_id))
with check (private.is_room_gm(room_id));

drop policy if exists room_evidence_member_read on public.room_evidence;
create policy room_evidence_member_read on public.room_evidence
for select to authenticated
using (
  private.is_room_member(room_id)
  and (released_at is not null or private.is_room_gm(room_id))
);

drop policy if exists room_missions_member_read on public.room_missions;
create policy room_missions_member_read on public.room_missions
for select to authenticated
using (
  private.is_room_member(room_id)
  and (released_at is not null or private.is_room_gm(room_id))
);

drop policy if exists player_evidence_owner_read on public.player_evidence;
create policy player_evidence_owner_read on public.player_evidence
for select to authenticated
using (
  private.is_room_gm(room_id)
  or private.is_own_room_member(member_id, room_id)
);

drop policy if exists player_missions_owner_read on public.player_missions;
create policy player_missions_owner_read on public.player_missions
for select to authenticated
using (
  private.is_room_gm(room_id)
  or private.is_own_room_member(member_id, room_id)
);

drop policy if exists score_entries_owner_read on public.score_entries;
create policy score_entries_owner_read on public.score_entries
for select to authenticated
using (
  private.is_room_gm(room_id)
  or private.is_own_room_member(member_id, room_id)
);

drop policy if exists final_verdicts_owner_read on public.final_verdicts;
create policy final_verdicts_owner_read on public.final_verdicts
for select to authenticated
using (
  private.is_room_gm(room_id)
  or private.is_own_room_member(member_id, room_id)
);

drop policy if exists final_verdicts_player_insert on public.final_verdicts;
create policy final_verdicts_player_insert on public.final_verdicts
for insert to authenticated
with check (
  private.is_own_room_member(member_id, room_id, 'player'::public.member_role)
);

-- The helper functions must not be callable through /rest/v1/rpc.
revoke all on function public.is_room_member(uuid) from public, anon, authenticated;
revoke all on function public.is_room_gm(uuid) from public, anon, authenticated;
revoke all on function public.is_own_room_member(uuid, uuid, public.member_role) from public, anon, authenticated;

-- Evidence and mission catalog rows are intentionally unavailable to browser clients.
-- Trusted server-side operations will read them after authenticating room membership.
revoke all on table public.evidence from anon, authenticated;
revoke all on table public.missions from anon, authenticated;
grant all on table public.evidence to service_role;
grant all on table public.missions to service_role;

-- Room creation/joining are intentional authenticated RPC entry points only.
revoke all on function public.create_room(text, text) from public, anon;
revoke all on function public.join_room(text, text) from public, anon;
grant execute on function public.create_room(text, text) to authenticated;
grant execute on function public.join_room(text, text) to authenticated;
