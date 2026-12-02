-- GIA PHA MAU: initial multiplayer schema
-- Run in Supabase SQL Editor. Review RLS policies before real gameplay.

create extension if not exists pgcrypto;

create type public.room_status as enum ('lobby','active','paused','finished');
create type public.member_role as enum ('gm','player');
create type public.mission_status as enum ('locked','available','in_progress','completed','failed');

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  join_code text not null unique,
  title text not null default 'Gia Phả Máu',
  status public.room_status not null default 'lobby',
  current_act int not null default 1 check (current_act between 1 and 5),
  host_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'player',
  display_name text not null,
  character_key text check (character_key in ('minh','an','diep','chau')),
  joined_at timestamptz not null default now(),
  unique(room_id,user_id),
  unique(room_id,character_key)
);

create table public.game_state (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  phase text not null default 'setup',
  timer_started_at timestamptz,
  timer_duration_seconds int,
  updated_at timestamptz not null default now()
);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  evidence_code text not null unique,
  title text not null,
  act int not null check (act between 1 and 5),
  visibility text not null check (visibility in ('public','assigned','gm_only')),
  assigned_character text check (assigned_character in ('minh','an','diep','chau')),
  content jsonb not null default '{}'::jsonb,
  is_released boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.missions (
  id uuid primary key default gen_random_uuid(),
  mission_code text not null unique,
  title text not null,
  act int not null check (act between 1 and 5),
  mission_type text not null,
  assigned_character text check (assigned_character in ('minh','an','diep','chau')),
  description_player text not null,
  instructions_gm text,
  max_points int not null default 0 check (max_points >= 0),
  status public.mission_status not null default 'locked'
);

create table public.player_evidence (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  evidence_id uuid not null references public.evidence(id) on delete cascade,
  member_id uuid not null references public.room_members(id) on delete cascade,
  acquired_at timestamptz not null default now(),
  unique(room_id,evidence_id,member_id)
);

create table public.player_missions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  mission_id uuid not null references public.missions(id) on delete cascade,
  member_id uuid not null references public.room_members(id) on delete cascade,
  status public.mission_status not null default 'locked',
  awarded_points int not null default 0 check (awarded_points >= 0),
  updated_at timestamptz not null default now(),
  unique(room_id,mission_id,member_id)
);

create table public.score_entries (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  member_id uuid not null references public.room_members(id) on delete cascade,
  category text not null,
  points int not null default 0 check (points >= 0),
  max_points int not null check (max_points >= 0 and points <= max_points),
  note_gm text,
  created_at timestamptz not null default now(),
  unique(room_id,member_id,category)
);

create table public.final_verdicts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  member_id uuid not null references public.room_members(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  locked boolean not null default true,
  unique(room_id,member_id)
);

-- Helper: is the current user a member of a room?
create or replace function public.is_room_member(target_room uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.room_members rm where rm.room_id=target_room and rm.user_id=auth.uid()) $$;

create or replace function public.is_room_gm(target_room uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.room_members rm where rm.room_id=target_room and rm.user_id=auth.uid() and rm.role='gm') $$;

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.game_state enable row level security;
alter table public.evidence enable row level security;
alter table public.missions enable row level security;
alter table public.player_evidence enable row level security;
alter table public.player_missions enable row level security;
alter table public.score_entries enable row level security;
alter table public.final_verdicts enable row level security;

-- Rooms: members can view; only host can update.
create policy "room members can read room" on public.rooms for select using (public.is_room_member(id) or host_user_id=auth.uid());
create policy "authenticated users can create room" on public.rooms for insert to authenticated with check (host_user_id=auth.uid());
create policy "host can update room" on public.rooms for update using (host_user_id=auth.uid()) with check (host_user_id=auth.uid());

-- Membership: users see members in rooms they belong to; GM controls assignment.
create policy "members can see room roster" on public.room_members for select using (public.is_room_member(room_id));
create policy "user can join as self" on public.room_members for insert to authenticated with check (user_id=auth.uid() and role='player');
create policy "gm can update room members" on public.room_members for update using (public.is_room_gm(room_id)) with check (public.is_room_gm(room_id));

create policy "members read game state" on public.game_state for select using (public.is_room_member(room_id));
create policy "gm manages game state" on public.game_state for all using (public.is_room_gm(room_id)) with check (public.is_room_gm(room_id));

-- Evidence/mission catalog is global content. GM-only fields must be served via a trusted server route in production.
create policy "released public evidence readable" on public.evidence for select using (
  is_released and visibility='public'
  or visibility='gm_only' and false
  or visibility='assigned' and false
);
create policy "gm manages evidence" on public.evidence for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "available public missions readable" on public.missions for select using (status <> 'locked' and assigned_character is null);
create policy "gm manages missions" on public.missions for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "members read own collected evidence" on public.player_evidence for select using (
  exists(select 1 from public.room_members rm where rm.id=member_id and rm.user_id=auth.uid())
  or public.is_room_gm(room_id)
);
create policy "gm assigns evidence" on public.player_evidence for all using (public.is_room_gm(room_id)) with check (public.is_room_gm(room_id));

create policy "members read own missions" on public.player_missions for select using (
  exists(select 1 from public.room_members rm where rm.id=member_id and rm.user_id=auth.uid())
  or public.is_room_gm(room_id)
);
create policy "gm manages player missions" on public.player_missions for all using (public.is_room_gm(room_id)) with check (public.is_room_gm(room_id));

create policy "members read own scores" on public.score_entries for select using (
  exists(select 1 from public.room_members rm where rm.id=member_id and rm.user_id=auth.uid())
  or public.is_room_gm(room_id)
);
create policy "gm manages scores" on public.score_entries for all using (public.is_room_gm(room_id)) with check (public.is_room_gm(room_id));

create policy "members read own verdict" on public.final_verdicts for select using (
  exists(select 1 from public.room_members rm where rm.id=member_id and rm.user_id=auth.uid())
  or public.is_room_gm(room_id)
);
create policy "players submit own verdict" on public.final_verdicts for insert with check (
  exists(select 1 from public.room_members rm where rm.id=member_id and rm.user_id=auth.uid() and rm.role='player')
);
create policy "gm can manage verdicts" on public.final_verdicts for all using (public.is_room_gm(room_id)) with check (public.is_room_gm(room_id));

-- Enable Realtime for room state and player progress.
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.room_members;
alter publication supabase_realtime add table public.game_state;
alter publication supabase_realtime add table public.player_evidence;
alter publication supabase_realtime add table public.player_missions;
