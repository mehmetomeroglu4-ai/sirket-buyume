-- FinSozluk: server-side feature gates and public-safe site settings.
-- Run after migrations 004, 006 and 007.

create or replace function public.fsz_site_setting_bool(p_key text, p_default boolean)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (s.value #>> '{}')::boolean
       from public.site_settings s
      where s.key = p_key),
    p_default
  );
$$;

revoke all on function public.fsz_site_setting_bool(text, boolean) from public;
grant execute on function public.fsz_site_setting_bool(text, boolean) to anon, authenticated;

-- Expose only the allow-listed runtime settings. The site_settings table itself
-- remains private and writable/readable only by administrators.
create or replace function public.get_public_site_settings()
returns table(key text, value jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select s.key, s.value
    from public.site_settings s
   where s.key = any (array[
     'site_name',
     'site_tagline',
     'contact_email',
     'maintenance_mode',
     'maintenance_message',
     'community_posting_enabled',
     'community_comments_enabled',
     'member_registration_enabled',
     'google_login_enabled',
     'announcements_enabled',
     'banner_ads_enabled',
     'public_glossary_enabled',
     'member_only_community',
     'default_theme',
     'default_language'
   ]);
$$;

revoke all on function public.get_public_site_settings() from public;
grant execute on function public.get_public_site_settings() to anon, authenticated;

grant select on public.topics, public.comments, public.likes to anon, authenticated;
grant insert, update, delete on public.topics, public.comments, public.likes to authenticated;

-- Enforce new account creation policy inside the Auth database, not just in UI.
-- Existing accounts can still sign in. Supabase Auth provider configuration
-- remains the authoritative switch for disabling an already-enabled OAuth provider.
create or replace function public.fsz_enforce_auth_signup_settings()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_provider text;
begin
  if not public.fsz_site_setting_bool('member_registration_enabled', true) then
    raise exception 'Yeni üye kaydı şu anda kapalı.';
  end if;

  v_provider := coalesce(new.raw_app_meta_data ->> 'provider', '');
  if v_provider = 'google'
     and not public.fsz_site_setting_bool('google_login_enabled', true) then
    raise exception 'Google ile kayıt şu anda kapalı.';
  end if;

  return new;
end;
$$;

drop trigger if exists fsz_auth_signup_settings on auth.users;
create trigger fsz_auth_signup_settings
before insert on auth.users
for each row execute function public.fsz_enforce_auth_signup_settings();

-- Public profile cards are visible when the community itself is public.
alter table public.community_profiles enable row level security;
grant select on public.community_profiles to anon, authenticated;
drop policy if exists fsz_profiles_public_read on public.community_profiles;
create policy fsz_profiles_public_read on public.community_profiles
  for select to anon, authenticated using (true);
drop policy if exists fsz_profiles_read_gate on public.community_profiles;
create policy fsz_profiles_read_gate on public.community_profiles as restrictive
  for select to anon, authenticated
  using (
    not public.fsz_site_setting_bool('member_only_community', true)
    or auth.uid() is not null
  );

-- Community read visibility follows the member_only_community setting.
-- Existing permissive owner/moderator policies remain in force for writes.
alter table public.topics enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;

drop policy if exists fsz_topics_public_read on public.topics;
create policy fsz_topics_public_read on public.topics
  for select to anon, authenticated using (true);
drop policy if exists fsz_topics_read_gate on public.topics;
create policy fsz_topics_read_gate on public.topics as restrictive
  for select to anon, authenticated
  using (
    not public.fsz_site_setting_bool('member_only_community', true)
    or auth.uid() is not null
  );
drop policy if exists fsz_topics_insert_gate on public.topics;
create policy fsz_topics_insert_gate on public.topics as restrictive
  for insert to authenticated
  with check (
    auth.uid() is not null
    and public.fsz_site_setting_bool('community_posting_enabled', true)
  );
drop policy if exists fsz_topics_update_gate on public.topics;
create policy fsz_topics_update_gate on public.topics as restrictive
  for update to authenticated
  using (
    auth.uid() is not null
  )
  with check (auth.uid() is not null);
drop policy if exists fsz_topics_delete_gate on public.topics;
create policy fsz_topics_delete_gate on public.topics as restrictive
  for delete to authenticated
  using (auth.uid() is not null);

drop policy if exists fsz_comments_public_read on public.comments;
create policy fsz_comments_public_read on public.comments
  for select to anon, authenticated using (true);
drop policy if exists fsz_comments_read_gate on public.comments;
create policy fsz_comments_read_gate on public.comments as restrictive
  for select to anon, authenticated
  using (
    not public.fsz_site_setting_bool('member_only_community', true)
    or auth.uid() is not null
  );
drop policy if exists fsz_comments_insert_gate on public.comments;
create policy fsz_comments_insert_gate on public.comments as restrictive
  for insert to authenticated
  with check (
    auth.uid() is not null
    and public.fsz_site_setting_bool('community_comments_enabled', true)
  );
drop policy if exists fsz_comments_update_gate on public.comments;
create policy fsz_comments_update_gate on public.comments as restrictive
  for update to authenticated
  using (
    auth.uid() is not null
  )
  with check (auth.uid() is not null);
drop policy if exists fsz_comments_delete_gate on public.comments;
create policy fsz_comments_delete_gate on public.comments as restrictive
  for delete to authenticated
  using (auth.uid() is not null);

drop policy if exists fsz_likes_public_read on public.likes;
create policy fsz_likes_public_read on public.likes
  for select to anon, authenticated using (true);
drop policy if exists fsz_likes_read_gate on public.likes;
create policy fsz_likes_read_gate on public.likes as restrictive
  for select to anon, authenticated
  using (
    not public.fsz_site_setting_bool('member_only_community', true)
    or auth.uid() is not null
  );
drop policy if exists fsz_likes_insert_gate on public.likes;
create policy fsz_likes_insert_gate on public.likes as restrictive
  for insert to authenticated
  with check (auth.uid() is not null);
drop policy if exists fsz_likes_update_gate on public.likes;
create policy fsz_likes_update_gate on public.likes as restrictive
  for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);
drop policy if exists fsz_likes_delete_gate on public.likes;
create policy fsz_likes_delete_gate on public.likes as restrictive
  for delete to authenticated
  using (auth.uid() is not null);
