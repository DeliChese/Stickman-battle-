-- Stickman Battle: Cloud Player Saves & Admin Grants
-- Project: ffbplkagixemvbjkffar

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- 1. Player cloud saves (full Save v2 JSONB + readable summary columns for Table Editor)
create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(btrim(username)) between 3 and 24),
  progress jsonb not null default '{}'::jsonb,
  revision bigint not null default 0 check (revision >= 0),
  last_write_id text,
  souls bigint not null default 0,
  emeralds bigint not null default 0,
  circuit_cores integer not null default 0,
  crimson_rubies integer not null default 0,
  owned_heroes_count integer not null default 1,
  best_wave integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists player_saves_username_lower_uidx
  on public.player_saves (lower(username));

drop trigger if exists trg_player_saves_updated_at on public.player_saves;
create trigger trg_player_saves_updated_at
  before update on public.player_saves
  for each row execute function public.set_updated_at();

alter table public.player_saves enable row level security;

revoke all on table public.player_saves from anon, authenticated;
grant select, insert, update on table public.player_saves to authenticated;

drop policy if exists "player_saves_select_own" on public.player_saves;
create policy "player_saves_select_own"
  on public.player_saves
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "player_saves_insert_own" on public.player_saves;
create policy "player_saves_insert_own"
  on public.player_saves
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "player_saves_update_own" on public.player_saves;
create policy "player_saves_update_own"
  on public.player_saves
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. Admin grants inbox (safe resource/unlock delivery without revision conflicts)
create table if not exists public.admin_grants (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  note text not null default '',
  add_souls bigint not null default 0 check (add_souls >= 0),
  add_emeralds bigint not null default 0 check (add_emeralds >= 0),
  add_circuit_cores integer not null default 0 check (add_circuit_cores >= 0),
  add_crimson_rubies integer not null default 0 check (add_crimson_rubies >= 0),
  unlock_heroes text[] not null default '{}'::text[],
  hero_level_set jsonb not null default '{}'::jsonb,
  unlock_campaign_map text check (
    unlock_campaign_map is null or unlock_campaign_map in (
      'crimson_moon',
      'sakura_ruins',
      'thunder_citadel',
      'obsidian_foundry',
      'astral_void_spire',
      'all'
    )
  ),
  unlock_expansion_map text check (
    unlock_expansion_map is null or unlock_expansion_map in ('map6', 'map7', 'map8', 'all')
  ),
  unlock_circuit_tier boolean not null default false,
  extra_payload jsonb not null default '{}'::jsonb,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists admin_grants_unclaimed_user_idx
  on public.admin_grants (user_id, created_at)
  where claimed_at is null;

alter table public.admin_grants enable row level security;

revoke all on table public.admin_grants from anon, authenticated;
grant select on table public.admin_grants to authenticated;
grant update (claimed_at) on table public.admin_grants to authenticated;

drop policy if exists "admin_grants_select_own" on public.admin_grants;
create policy "admin_grants_select_own"
  on public.admin_grants
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "admin_grants_claim_own" on public.admin_grants;
create policy "admin_grants_claim_own"
  on public.admin_grants
  for update
  to authenticated
  using ((select auth.uid()) = user_id and claimed_at is null)
  with check ((select auth.uid()) = user_id and claimed_at is not null);
