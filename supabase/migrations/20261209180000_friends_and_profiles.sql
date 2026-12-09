-- Perfis (nome de usuário para adicionar amigos)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_read" on public.profiles for select to authenticated using (true);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end; $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
insert into public.profiles (id) select id from auth.users on conflict do nothing;

-- Amizades
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null default auth.uid() references auth.users(id) on delete cascade,
  addressee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_addressee_idx on public.friendships (addressee);
create index friendships_requester_idx on public.friendships (requester);
alter table public.friendships enable row level security;
create policy "friendships_select" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));
create policy "friendships_insert" on public.friendships for insert to authenticated
  with check ((select auth.uid()) = requester and status = 'pending');
create policy "friendships_accept" on public.friendships for update to authenticated
  using ((select auth.uid()) = addressee) with check ((select auth.uid()) = addressee and status = 'accepted');
create policy "friendships_delete" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester, addressee));
revoke update on public.friendships from authenticated, anon;
grant update (status) on public.friendships to authenticated;

-- Verificação de amizade (fora do esquema exposto pela API)
create schema if not exists private;
grant usage on schema private to authenticated;
create or replace function private.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = (select auth.uid()) and f.addressee = other)
        or (f.addressee = (select auth.uid()) and f.requester = other))
  );
$$;
revoke execute on function private.is_friend(uuid) from public, anon;
grant execute on function private.is_friend(uuid) to authenticated;

-- Amigos podem ver a estante e a meta um do outro (só leitura)
drop policy "books_select_own" on public.books;
create policy "books_select_own_or_friends" on public.books for select to authenticated
  using ((select auth.uid()) = user_id or private.is_friend(user_id));
drop policy "goals_all_own" on public.reading_goals;
create policy "goals_select_own_or_friends" on public.reading_goals for select to authenticated
  using ((select auth.uid()) = user_id or private.is_friend(user_id));
create policy "goals_insert_own" on public.reading_goals for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "goals_update_own" on public.reading_goals for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "goals_delete_own" on public.reading_goals for delete to authenticated using ((select auth.uid()) = user_id);
