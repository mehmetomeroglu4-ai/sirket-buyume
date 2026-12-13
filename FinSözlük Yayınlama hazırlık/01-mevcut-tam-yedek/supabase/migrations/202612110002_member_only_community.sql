-- finsozluk: topluluk ve kullanıcı favorileri yalnızca oturum açmış üyelere açık.
-- RESTRICTIVE politikalar, eski geniş permissive politikaların anon erişimi açmasını engeller.
-- Mevcut permissive politikalar korunur; kullanıcı/konu sahipliği kuralları ayrıca geçerli kalır.

alter table if exists public.topics enable row level security;
alter table if exists public.comments enable row level security;
alter table if exists public.likes enable row level security;
alter table if exists public.favorites enable row level security;

drop policy if exists "members_only_topics_access" on public.topics;
create policy "members_only_topics_access"
on public.topics as restrictive
for all to public
using ((select auth.uid()) is not null)
with check ((select auth.uid()) is not null);

drop policy if exists "members_only_comments_access" on public.comments;
create policy "members_only_comments_access"
on public.comments as restrictive
for all to public
using ((select auth.uid()) is not null)
with check ((select auth.uid()) is not null);

drop policy if exists "members_only_likes_access" on public.likes;
create policy "members_only_likes_access"
on public.likes as restrictive
for all to public
using ((select auth.uid()) is not null)
with check ((select auth.uid()) is not null);

drop policy if exists "members_only_favorites_access" on public.favorites;
create policy "members_only_favorites_access"
on public.favorites as restrictive
for all to public
using ((select auth.uid()) is not null)
with check ((select auth.uid()) is not null);

-- Not: Bu kısıtlar anon erişimini kapatır; mevcut permissive politikaların
-- kayıt sahibine göre insert/update/delete yetkilerini ayrıca doğru tanımlaması gerekir.
