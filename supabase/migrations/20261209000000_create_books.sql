-- Livros
create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  author text,
  isbn text,
  cover_url text,
  pages integer check (pages is null or pages >= 0),
  genre text,
  status text not null default 'read' check (status in ('read','reading','want')),
  rating smallint check (rating is null or rating between 0 and 5),
  started_at date,
  finished_at date,
  current_page integer default 0,
  favorite boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);
create index books_user_idx on public.books(user_id);
alter table public.books enable row level security;
create policy "books_select_own" on public.books for select to authenticated using ((select auth.uid()) = user_id);
create policy "books_insert_own" on public.books for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "books_update_own" on public.books for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "books_delete_own" on public.books for delete to authenticated using ((select auth.uid()) = user_id);

-- Metas anuais
create table public.reading_goals (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  year integer not null,
  target_books integer not null check (target_books > 0),
  primary key (user_id, year)
);
alter table public.reading_goals enable row level security;
create policy "goals_all_own" on public.reading_goals for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Fotos das capas
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers','covers', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "covers_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "covers_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "covers_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
