-- Stickman Battle: Username-only Cloud Auth Recovery Storage (zero email sending)
-- Project: ffbplkagixemvbjkffar

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.cloud_account_recovery (
  user_id uuid primary key references auth.users(id) on delete cascade,
  login_key text not null unique,
  recovery_hash text not null,
  updated_at timestamptz not null default now()
);

alter table private.cloud_account_recovery enable row level security;
revoke all on table private.cloud_account_recovery from public, anon, authenticated;

-- Service-role-only lookup helper for Edge Function `username-auth`
create or replace function public.sr_lookup_cloud_login(p_login text)
returns table (user_id uuid, recovery_hash text, login_key text)
language sql
security definer
set search_path = ''
as $$
  with norm as (
    select lower(btrim(coalesce(p_login, ''))) as key
  ),
  matched as (
    select r.user_id, r.recovery_hash, r.login_key, 1 as prio
    from private.cloud_account_recovery r, norm
    where r.login_key = norm.key
    union all
    select ps.user_id, r.recovery_hash, coalesce(r.login_key, norm.key) as login_key, 2 as prio
    from public.player_saves ps
    join norm on lower(btrim(ps.username)) = norm.key
    left join private.cloud_account_recovery r on r.user_id = ps.user_id
  )
  select m.user_id, m.recovery_hash, m.login_key
  from matched m
  order by m.prio asc
  limit 1;
$$;

revoke execute on function public.sr_lookup_cloud_login(text) from public, anon, authenticated;
grant execute on function public.sr_lookup_cloud_login(text) to service_role;

-- Service-role-only upsert helper for recovery hash
create or replace function public.sr_upsert_cloud_recovery(
  p_user_id uuid,
  p_login_key text,
  p_recovery_hash text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.cloud_account_recovery (user_id, login_key, recovery_hash, updated_at)
  values (p_user_id, lower(btrim(p_login_key)), p_recovery_hash, now())
  on conflict (user_id) do update
  set login_key = excluded.login_key,
      recovery_hash = excluded.recovery_hash,
      updated_at = now();
end;
$$;

revoke execute on function public.sr_upsert_cloud_recovery(uuid, text, text) from public, anon, authenticated;
grant execute on function public.sr_upsert_cloud_recovery(uuid, text, text) to service_role;
