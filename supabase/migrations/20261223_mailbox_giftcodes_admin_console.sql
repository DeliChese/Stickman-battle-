-- Stickman Battle: Mailbox, Gift Codes, Admin Console, Circuit Line Tickets & Coins alignment
-- Project: ffbplkagixemvbjkffar

-- 1. Align currency column names to `coins` and add `circuit_line_tickets`
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'player_saves' and column_name = 'souls'
  ) then
    alter table public.player_saves rename column souls to coins;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'admin_grants' and column_name = 'add_souls'
  ) then
    alter table public.admin_grants rename column add_souls to add_coins;
  end if;
end;
$$;

alter table public.player_saves
  add column if not exists circuit_line_tickets integer not null default 0 check (circuit_line_tickets >= 0);

-- 2. Upgrade public.admin_grants into a full Mailbox table
alter table public.admin_grants
  add column if not exists title text not null default 'Quà từ Ban Điều Hành',
  add column if not exists message text not null default '',
  add column if not exists sender_name text not null default 'Ban Điều Hành',
  add column if not exists source_code text,
  add column if not exists add_circuit_line_tickets integer not null default 0 check (add_circuit_line_tickets >= 0),
  add column if not exists read_at timestamptz;

-- 3. Admin users registry (players can only read their own row)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on table public.admin_users from anon, authenticated;
grant select on table public.admin_users to authenticated;

drop policy if exists "admin_users_select_own" on public.admin_users;
create policy "admin_users_select_own"
  on public.admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Seed game owner account
insert into public.admin_users (user_id, role)
values ('45c6bcf5-592f-4cfc-a74d-f6374b99f7d5', 'owner')
on conflict (user_id) do nothing;

-- Allow admins to inspect player_saves
drop policy if exists "player_saves_admin_select" on public.player_saves;
create policy "player_saves_admin_select"
  on public.player_saves
  for select
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- Grants & RLS for Mailbox (public.admin_grants)
revoke all on table public.admin_grants from anon, authenticated;
grant select, insert, delete on table public.admin_grants to authenticated;
grant update (claimed_at, read_at) on table public.admin_grants to authenticated;

drop policy if exists "admin_grants_select_own" on public.admin_grants;
create policy "admin_grants_select_own"
  on public.admin_grants
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

drop policy if exists "admin_grants_claim_own" on public.admin_grants;
create policy "admin_grants_claim_own"
  on public.admin_grants
  for update
  to authenticated
  using ((select auth.uid()) = user_id and claimed_at is null)
  with check ((select auth.uid()) = user_id and claimed_at is not null);

drop policy if exists "admin_grants_admin_insert" on public.admin_grants;
create policy "admin_grants_admin_insert"
  on public.admin_grants
  for insert
  to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "admin_grants_admin_delete" on public.admin_grants;
create policy "admin_grants_admin_delete"
  on public.admin_grants
  for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 4. Gift Codes table (admin-only direct access; players redeem via RPC)
create table if not exists public.gift_codes (
  id bigint generated always as identity primary key,
  code text not null check (char_length(btrim(code)) between 3 and 32),
  title text not null default 'Quà Gift Code',
  message text not null default '',
  add_coins bigint not null default 0 check (add_coins >= 0),
  add_emeralds bigint not null default 0 check (add_emeralds >= 0),
  add_circuit_cores integer not null default 0 check (add_circuit_cores >= 0),
  add_crimson_rubies integer not null default 0 check (add_crimson_rubies >= 0),
  add_circuit_line_tickets integer not null default 0 check (add_circuit_line_tickets >= 0),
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
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists gift_codes_upper_code_uidx
  on public.gift_codes (upper(btrim(code)));

create index if not exists gift_codes_created_by_idx
  on public.gift_codes (created_by);

alter table public.gift_codes enable row level security;
revoke all on table public.gift_codes from anon, authenticated;
grant select, insert, update, delete on table public.gift_codes to authenticated;

drop policy if exists "gift_codes_admin_select" on public.gift_codes;
create policy "gift_codes_admin_select"
  on public.gift_codes for select to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "gift_codes_admin_insert" on public.gift_codes;
create policy "gift_codes_admin_insert"
  on public.gift_codes for insert to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "gift_codes_admin_update" on public.gift_codes;
create policy "gift_codes_admin_update"
  on public.gift_codes for update to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "gift_codes_admin_delete" on public.gift_codes;
create policy "gift_codes_admin_delete"
  on public.gift_codes for delete to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 5. Gift Code Redemptions (strictly 1 redemption per account per code)
create table if not exists public.gift_code_redemptions (
  code_id bigint not null references public.gift_codes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  grant_id bigint references public.admin_grants(id) on delete set null,
  redeemed_at timestamptz not null default now(),
  primary key (code_id, user_id)
);

create index if not exists gift_code_redemptions_user_idx
  on public.gift_code_redemptions (user_id);

create index if not exists gift_code_redemptions_grant_idx
  on public.gift_code_redemptions (grant_id);

alter table public.gift_code_redemptions enable row level security;
revoke all on table public.gift_code_redemptions from anon, authenticated;
grant select on table public.gift_code_redemptions to authenticated;

drop policy if exists "gift_code_redemptions_select_own_or_admin" on public.gift_code_redemptions;
create policy "gift_code_redemptions_select_own_or_admin"
  on public.gift_code_redemptions for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

-- 6. Atomic Gift Code Redemption RPC
create or replace function public.redeem_gift_code(p_code text)
returns setof public.admin_grants
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_norm text := upper(btrim(coalesce(p_code, '')));
  v_gc public.gift_codes%rowtype;
  v_grant public.admin_grants%rowtype;
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập tài khoản đám mây để nhập Gift Code.';
  end if;

  if char_length(v_norm) < 3 then
    raise exception 'Mã Gift Code không hợp lệ.';
  end if;

  select * into v_gc
  from public.gift_codes
  where upper(btrim(code)) = v_norm
  for update;

  if not found then
    raise exception 'Không tìm thấy mã Gift Code "%".', v_norm;
  end if;

  if not v_gc.active then
    raise exception 'Mã Gift Code "%" đã tạm khóa.', v_norm;
  end if;

  if v_gc.expires_at is not null and v_gc.expires_at <= now() then
    raise exception 'Mã Gift Code "%" đã hết hạn.', v_norm;
  end if;

  if v_gc.max_uses is not null and v_gc.used_count >= v_gc.max_uses then
    raise exception 'Mã Gift Code "%" đã hết lượt sử dụng.', v_norm;
  end if;

  begin
    insert into public.gift_code_redemptions (code_id, user_id)
    values (v_gc.id, v_uid);
  exception when unique_violation then
    raise exception 'Tài khoản này đã sử dụng mã Gift Code "%" rồi.', v_norm;
  end;

  update public.gift_codes
  set used_count = used_count + 1
  where id = v_gc.id;

  insert into public.admin_grants (
    user_id,
    title,
    message,
    sender_name,
    source_code,
    note,
    add_coins,
    add_emeralds,
    add_circuit_cores,
    add_crimson_rubies,
    add_circuit_line_tickets,
    unlock_heroes,
    hero_level_set,
    unlock_campaign_map,
    unlock_expansion_map,
    unlock_circuit_tier,
    extra_payload
  )
  values (
    v_uid,
    v_gc.title,
    v_gc.message,
    'Gift Code: ' || v_gc.code,
    v_gc.code,
    'Đổi từ Gift Code ' || v_gc.code,
    v_gc.add_coins,
    v_gc.add_emeralds,
    v_gc.add_circuit_cores,
    v_gc.add_crimson_rubies,
    v_gc.add_circuit_line_tickets,
    v_gc.unlock_heroes,
    v_gc.hero_level_set,
    v_gc.unlock_campaign_map,
    v_gc.unlock_expansion_map,
    v_gc.unlock_circuit_tier,
    v_gc.extra_payload
  )
  returning * into v_grant;

  update public.gift_code_redemptions
  set grant_id = v_grant.id
  where code_id = v_gc.id and user_id = v_uid;

  return next v_grant;
end;
$$;

revoke execute on function public.redeem_gift_code(text) from public, anon;
grant execute on function public.redeem_gift_code(text) to authenticated;
