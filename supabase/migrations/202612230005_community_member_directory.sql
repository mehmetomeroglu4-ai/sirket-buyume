-- Keep a searchable public-facing community directory for every registered member.
-- Only username/display name/bio are exposed through community_profiles RLS.
create or replace function private.fsz_create_community_profile_on_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text;
begin
  select p.username
    into v_username
    from public.profiles p
   where p.id = new.id;

  v_username := coalesce(nullif(btrim(v_username), ''), 'uye_' || left(new.id::text, 8));

  insert into public.community_profiles (user_id, username, display_name)
  values (new.id, v_username, v_username)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function private.fsz_create_community_profile_on_signup() from public, anon, authenticated;

drop trigger if exists zz_community_profile_directory on auth.users;
create trigger zz_community_profile_directory
after insert on auth.users
for each row execute function private.fsz_create_community_profile_on_signup();

-- Backfill existing registered members who do not yet have a community profile.
insert into public.community_profiles (user_id, username, display_name)
select p.id, p.username, p.username
from public.profiles p
left join public.community_profiles cp on cp.user_id = p.id
where cp.user_id is null
on conflict (user_id) do nothing;
