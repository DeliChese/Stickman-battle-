-- Stickman Battle: Friends, Friend Requests & Social Presence Support
-- Project: ffbplkagixemvbjkffar

-- 1. Friendships table
create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_no_self check (requester_id <> addressee_id)
);

-- Unordered pair uniqueness (prevents duplicate A->B and B->A rows)
create unique index if not exists idx_friendships_pair_unique
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create index if not exists idx_friendships_requester_status
  on public.friendships (requester_id, status);

create index if not exists idx_friendships_addressee_status
  on public.friendships (addressee_id, status);

-- 2. RLS & Grants
alter table public.friendships enable row level security;

revoke all on table public.friendships from anon, authenticated;
grant select, insert, update, delete on table public.friendships to authenticated;

drop policy if exists "friendships_select_own" on public.friendships;
create policy "friendships_select_own"
  on public.friendships
  for select
  to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  );

drop policy if exists "friendships_insert_own" on public.friendships;
create policy "friendships_insert_own"
  on public.friendships
  for insert
  to authenticated
  with check (
    (select auth.uid()) = requester_id
    and requester_id <> addressee_id
    and status = 'pending'
  );

drop policy if exists "friendships_update_addressee" on public.friendships;
create policy "friendships_update_addressee"
  on public.friendships
  for update
  to authenticated
  using (
    (select auth.uid()) = addressee_id
    and status = 'pending'
  )
  with check (
    (select auth.uid()) = addressee_id
    and status in ('accepted', 'blocked')
  );

drop policy if exists "friendships_delete_own" on public.friendships;
create policy "friendships_delete_own"
  on public.friendships
  for delete
  to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  );

-- 3. Search players by #UID / UID or username substring (minimal public fields only)
create or replace function public.friends_search_player(p_query text)
returns table (
  user_id uuid,
  player_uid integer,
  username text,
  best_wave integer,
  owned_heroes_count integer,
  relation text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_raw text := btrim(coalesce(p_query, ''));
  v_uid_str text := ltrim(btrim(coalesce(p_query, '')), '#');
  v_lower text := lower(btrim(coalesce(p_query, '')));
begin
  if v_caller is null then
    raise exception 'Bạn cần đăng nhập để tìm bạn bè.';
  end if;

  if char_length(v_raw) < 2 then
    return;
  end if;

  return query
  select
    ps.user_id,
    ps.player_uid,
    ps.username,
    ps.best_wave,
    ps.owned_heroes_count,
    case
      when f.id is null then 'none'
      when f.status = 'accepted' then 'accepted'
      when f.status = 'blocked' then 'blocked'
      when f.requester_id = v_caller then 'pending_out'
      else 'pending_in'
    end as relation
  from public.player_saves ps
  left join public.friendships f
    on least(f.requester_id, f.addressee_id) = least(v_caller, ps.user_id)
   and greatest(f.requester_id, f.addressee_id) = greatest(v_caller, ps.user_id)
  where ps.user_id <> v_caller
    and (
      (v_uid_str ~ '^[0-9]{1,9}$' and ps.player_uid = v_uid_str::integer)
      or lower(ps.username) like '%' || replace(replace(replace(v_lower, '\', '\\'), '%', '\%'), '_', '\_') || '%' escape '\'
    )
  order by
    case
      when v_uid_str ~ '^[0-9]{1,9}$' and ps.player_uid = v_uid_str::integer then 0
      when lower(ps.username) = v_lower then 1
      else 2
    end,
    ps.player_uid asc
  limit 8;
end;
$$;

revoke execute on function public.friends_search_player(text) from public, anon;
grant execute on function public.friends_search_player(text) to authenticated;

-- 4. List all accepted and pending friendships for the caller
create or replace function public.friends_list_all()
returns table (
  friendship_id bigint,
  user_id uuid,
  player_uid integer,
  username text,
  best_wave integer,
  owned_heroes_count integer,
  status text,
  direction text,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
begin
  if v_caller is null then
    raise exception 'Bạn cần đăng nhập để xem danh sách bạn bè.';
  end if;

  return query
  select
    f.id as friendship_id,
    ps.user_id,
    ps.player_uid,
    ps.username,
    ps.best_wave,
    ps.owned_heroes_count,
    f.status,
    case
      when f.requester_id = v_caller then 'outgoing'
      else 'incoming'
    end as direction,
    f.updated_at
  from public.friendships f
  join public.player_saves ps
    on ps.user_id = case when f.requester_id = v_caller then f.addressee_id else f.requester_id end
  where (f.requester_id = v_caller or f.addressee_id = v_caller)
    and f.status in ('pending', 'accepted')
  order by
    case when f.status = 'accepted' then 0 else 1 end,
    f.updated_at desc;
end;
$$;

revoke execute on function public.friends_list_all() from public, anon;
grant execute on function public.friends_list_all() to authenticated;

-- 5. Send a friend request (auto-accepts reciprocal pending request)
create or replace function public.friends_send_request(p_target_query text)
returns table (
  friendship_id bigint,
  status text,
  target_user_id uuid,
  target_username text,
  target_player_uid integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_raw text := btrim(coalesce(p_target_query, ''));
  v_uid_str text := ltrim(btrim(coalesce(p_target_query, '')), '#');
  v_target public.player_saves%rowtype;
  v_existing public.friendships%rowtype;
  v_new_id bigint;
  v_status text;
begin
  if v_caller is null then
    raise exception 'Bạn cần đăng nhập để gửi lời mời kết bạn.';
  end if;

  if v_raw = '' then
    raise exception 'Hãy nhập #UID hoặc tên người chơi.';
  end if;

  select ps.*
  into v_target
  from public.player_saves ps
  where (v_uid_str ~ '^[0-9]{1,9}$' and ps.player_uid = v_uid_str::integer)
     or lower(btrim(ps.username)) = lower(v_raw)
     or (v_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and ps.user_id = v_raw::uuid)
  order by
    case
      when v_uid_str ~ '^[0-9]{1,9}$' and ps.player_uid = v_uid_str::integer then 0
      when v_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and ps.user_id = v_raw::uuid then 1
      else 2
    end
  limit 1;

  if not found then
    raise exception 'Không tìm thấy người chơi này.';
  end if;

  if v_target.user_id = v_caller then
    raise exception 'Bạn không thể tự kết bạn với chính mình.';
  end if;

  select f.*
  into v_existing
  from public.friendships f
  where least(f.requester_id, f.addressee_id) = least(v_caller, v_target.user_id)
    and greatest(f.requester_id, f.addressee_id) = greatest(v_caller, v_target.user_id)
  limit 1;

  if found then
    if v_existing.status = 'accepted' then
      raise exception 'Hai bạn đã là bạn bè.';
    elsif v_existing.status = 'blocked' then
      raise exception 'Không thể gửi lời mời kết bạn cho người chơi này.';
    elsif v_existing.requester_id = v_caller then
      raise exception 'Bạn đã gửi lời mời kết bạn cho người chơi này rồi.';
    else
      -- Reciprocal pending request -> auto-accept!
      update public.friendships f
      set status = 'accepted', updated_at = now()
      where f.id = v_existing.id
      returning f.id, f.status into v_new_id, v_status;
    end if;
  else
    insert into public.friendships (requester_id, addressee_id, status)
    values (v_caller, v_target.user_id, 'pending')
    returning id, public.friendships.status into v_new_id, v_status;
  end if;

  return query
  select v_new_id, v_status, v_target.user_id, v_target.username, v_target.player_uid;
end;
$$;

revoke execute on function public.friends_send_request(text) from public, anon;
grant execute on function public.friends_send_request(text) to authenticated;

-- 6. Accept or decline an incoming pending friend request
create or replace function public.friends_respond_request(p_friendship_id bigint, p_accept boolean)
returns table (
  friendship_id bigint,
  status text,
  other_user_id uuid
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_row public.friendships%rowtype;
begin
  if v_caller is null then
    raise exception 'Bạn cần đăng nhập để phản hồi lời mời kết bạn.';
  end if;

  select f.*
  into v_row
  from public.friendships f
  where f.id = p_friendship_id
    and f.addressee_id = v_caller
    and f.status = 'pending'
  limit 1;

  if not found then
    raise exception 'Lời mời kết bạn không tồn tại hoặc đã được xử lý.';
  end if;

  if p_accept then
    update public.friendships f
    set status = 'accepted', updated_at = now()
    where f.id = v_row.id;

    return query select v_row.id, 'accepted'::text, v_row.requester_id;
  else
    delete from public.friendships f where f.id = v_row.id;

    return query select v_row.id, 'declined'::text, v_row.requester_id;
  end if;
end;
$$;

revoke execute on function public.friends_respond_request(bigint, boolean) from public, anon;
grant execute on function public.friends_respond_request(bigint, boolean) to authenticated;

-- 7. Remove a friend or cancel an outgoing/incoming pending request
create or replace function public.friends_remove(p_friendship_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_deleted integer := 0;
begin
  if v_caller is null then
    raise exception 'Bạn cần đăng nhập để xóa bạn bè.';
  end if;

  delete from public.friendships f
  where f.id = p_friendship_id
    and (f.requester_id = v_caller or f.addressee_id = v_caller);

  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

revoke execute on function public.friends_remove(bigint) from public, anon;
grant execute on function public.friends_remove(bigint) to authenticated;
