-- Şirket Büyüme: üyelik ve favoriler (Supabase SQL Editor'de bir kez çalıştırın)

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  cik text not null check (cik ~ '^[0-9]{1,10}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, cik)
);

alter table public.profiles  enable row level security;
alter table public.favorites enable row level security;

drop policy if exists "profil: kendini oku" on public.profiles;
create policy "profil: kendini oku" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "favori: kendi satırların" on public.favorites;
create policy "favori: kendi satırların" on public.favorites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Kayıt olunca kullanıcı adını profile yazar
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', 'uye_' || substr(new.id::text, 1, 8)));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
