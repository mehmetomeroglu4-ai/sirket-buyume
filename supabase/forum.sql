-- Şirket Büyüme: topluluk forumu (schema.sql çalıştırıldıktan SONRA, SQL Editor'de bir kez çalıştırın)

create table if not exists public.topics (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  username text not null default '',
  category text not null check (category in ('Şirket analizleri','Çeyreklik sonuçlar','Yatırım fikirleri','Genel sohbet')),
  title text not null check (char_length(title) between 5 and 140),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  topic_id bigint not null references public.topics(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  username text not null default '',
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create table if not exists public.likes (
  topic_id bigint not null references public.topics(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (topic_id, user_id)
);
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id bigint references public.topics(id) on delete cascade,
  comment_id bigint references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (topic_id is not null or comment_id is not null)
);
create index if not exists comments_topic_idx on public.comments(topic_id, created_at);
create index if not exists topics_created_idx on public.topics(created_at desc);

-- Kullanıcı adını istemciden değil sunucudan al (taklit edilemesin)
create or replace function public.set_author() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  select username into new.username from public.profiles where id = auth.uid();
  if new.username is null then new.username := 'uye'; end if;
  return new;
end $$;
drop trigger if exists topics_author on public.topics;
create trigger topics_author before insert on public.topics for each row execute function public.set_author();
drop trigger if exists comments_author on public.comments;
create trigger comments_author before insert on public.comments for each row execute function public.set_author();

alter table public.topics   enable row level security;
alter table public.comments enable row level security;
alter table public.likes    enable row level security;
alter table public.reports  enable row level security;

drop policy if exists "topics oku" on public.topics;     create policy "topics oku" on public.topics for select using (true);
drop policy if exists "topics yaz" on public.topics;     create policy "topics yaz" on public.topics for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "topics sil" on public.topics;     create policy "topics sil" on public.topics for delete to authenticated using (auth.uid() = user_id);
drop policy if exists "comments oku" on public.comments; create policy "comments oku" on public.comments for select using (true);
drop policy if exists "comments yaz" on public.comments; create policy "comments yaz" on public.comments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "comments sil" on public.comments; create policy "comments sil" on public.comments for delete to authenticated using (auth.uid() = user_id);
drop policy if exists "likes oku" on public.likes;       create policy "likes oku" on public.likes for select using (true);
drop policy if exists "likes yaz" on public.likes;       create policy "likes yaz" on public.likes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "likes sil" on public.likes;       create policy "likes sil" on public.likes for delete to authenticated using (auth.uid() = user_id);
drop policy if exists "reports yaz" on public.reports;   create policy "reports yaz" on public.reports for insert to authenticated with check (auth.uid() = user_id);
