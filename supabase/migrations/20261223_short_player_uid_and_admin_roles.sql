-- Stickman Battle: Short 6-digit Player ID (player_uid) & Easy Admin Role Management
-- Project: ffbplkagixemvbjkffar

-- 1. Sequential short public ID for players (100001, 100002, ...)
create sequence if not exists public.player_uid_seq start with 100001 increment by 1;
grant usage, select on sequence public.player_uid_seq to authenticated;

alter table public.player_saves
  add column if not exists player_uid integer unique;

update public.player_saves
set player_uid = nextval('public.player_uid_seq')
where player_uid is null;

alter table public.player_saves
  alter column player_uid set not null,
  alter column player_uid set default nextval('public.player_uid_seq');

create or replace function public.assign_and_protect_player_uid()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.player_uid := nextval('public.player_uid_seq');
  elsif tg_op = 'UPDATE' then
    new.player_uid := old.player_uid;
  end if;
  return new;
end;
$$;

revoke execute on function public.assign_and_protect_player_uid() from public, anon, authenticated;

drop trigger if exists trg_player_saves_protect_uid on public.player_saves;
create trigger trg_player_saves_protect_uid
  before insert or update on public.player_saves
  for each row execute function public.assign_and_protect_player_uid();

-- 2. Seed current owner account (dezhi) if present in auth.users
insert into public.admin_users (user_id, role)
select '8288e091-f211-433b-be4e-6d431991a1d7'::uuid, 'owner'
where exists (
  select 1 from auth.users where id = '8288e091-f211-433b-be4e-6d431991a1d7'::uuid
)
on conflict (user_id) do update set role = 'owner';

-- 3. Extend service-role login lookup to also accept short numeric Player ID (#100001 or 100001)
create or replace function public.sr_lookup_cloud_login(p_login text)
returns table (user_id uuid, recovery_hash text, login_key text)
language sql
security definer
set search_path = ''
as $$
  with norm as (
    select
      lower(btrim(coalesce(p_login, ''))) as key,
      ltrim(btrim(coalesce(p_login, '')), '#') as uid_str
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
    union all
    select ps.user_id, r.recovery_hash, coalesce(r.login_key, lower(ps.username)) as login_key, 3 as prio
    from public.player_saves ps
    join norm on norm.uid_str ~ '^[0-9]{1,9}$' and ps.player_uid = norm.uid_str::integer
    left join private.cloud_account_recovery r on r.user_id = ps.user_id
  )
  select m.user_id, m.recovery_hash, m.login_key
  from matched m
  order by m.prio asc
  limit 1;
$$;

revoke execute on function public.sr_lookup_cloud_login(text) from public, anon, authenticated;
grant execute on function public.sr_lookup_cloud_login(text) to service_role;

-- 4. Safe Admin Role RPCs (avoid recursive RLS on public.admin_users)
create or replace function public.admin_list_roles()
returns table (user_id uuid, role text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
begin
  if v_caller is null or not exists (
    select 1 from public.admin_users au where au.user_id = v_caller
  ) then
    raise exception 'Bạn không có quyền xem danh sách quản trị viên.';
  end if;

  return query
    select au.user_id, au.role
    from public.admin_users au;
end;
$$;

revoke execute on function public.admin_list_roles() from public, anon;
grant execute on function public.admin_list_roles() to authenticated;

create or replace function public.admin_set_user_role(p_target_user_id uuid, p_make_admin boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_caller_role text;
  v_target_role text;
begin
  if v_caller is null then
    raise exception 'Bạn cần đăng nhập để thực hiện thao tác này.';
  end if;

  select au.role into v_caller_role
  from public.admin_users au
  where au.user_id = v_caller;

  if v_caller_role is distinct from 'owner' then
    raise exception 'Chỉ Chủ sở hữu (Owner) mới được cấp hoặc gỡ quyền Admin.';
  end if;

  if p_target_user_id is null then
    raise exception 'Thiếu thông tin tài khoản mục tiêu.';
  end if;

  if p_target_user_id = v_caller then
    raise exception 'Không thể tự thay đổi quyền của chính Owner.';
  end if;

  select au.role into v_target_role
  from public.admin_users au
  where au.user_id = p_target_user_id;

  if v_target_role = 'owner' then
    raise exception 'Không thể thay đổi quyền của tài khoản Owner.';
  end if;

  if p_make_admin then
    if not exists (select 1 from auth.users where id = p_target_user_id) then
      raise exception 'Không tìm thấy tài khoản người chơi này.';
    end if;

    insert into public.admin_users (user_id, role)
    values (p_target_user_id, 'admin')
    on conflict (user_id) do update set role = 'admin';

    return 'admin';
  else
    delete from public.admin_users
    where user_id = p_target_user_id and role <> 'owner';

    return 'player';
  end if;
end;
$$;

revoke execute on function public.admin_set_user_role(uuid, boolean) from public, anon;
grant execute on function public.admin_set_user_role(uuid, boolean) to authenticated;

create or replace function public.admin_set_role_by_uid(p_player_uid integer, p_make_admin boolean)
returns table (user_id uuid, player_uid integer, username text, role text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_caller_role text;
  v_target public.player_saves%rowtype;
  v_result_role text;
begin
  if v_caller is null then
    raise exception 'Bạn cần đăng nhập để thực hiện thao tác này.';
  end if;

  select au.role into v_caller_role
  from public.admin_users au
  where au.user_id = v_caller;

  if v_caller_role is distinct from 'owner' then
    raise exception 'Chỉ Chủ sở hữu (Owner) mới được cấp hoặc gỡ quyền Admin.';
  end if;

  select * into v_target
  from public.player_saves ps
  where ps.player_uid = p_player_uid;

  if not found then
    raise exception 'Không tìm thấy người chơi có ID #%.', p_player_uid;
  end if;

  v_result_role := public.admin_set_user_role(v_target.user_id, p_make_admin);

  return query
    select v_target.user_id, v_target.player_uid, v_target.username, v_result_role;
end;
$$;

revoke execute on function public.admin_set_role_by_uid(integer, boolean) from public, anon;
grant execute on function public.admin_set_role_by_uid(integer, boolean) to authenticated;
