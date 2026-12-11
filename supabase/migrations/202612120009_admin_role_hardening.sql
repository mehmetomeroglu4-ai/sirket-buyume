-- FinSozluk: enforce administrator hierarchy in privileged member-management RPCs.
-- Run after 202612120006_admin_modules.sql.
-- A regular admin may manage members/moderators, but cannot modify or ban admin accounts.
-- Only super_admin may grant/revoke admin-level roles or manage admin accounts.

create or replace function public.admin_set_member_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_caller_role text := coalesce(auth.jwt()->'app_metadata'->>'role', '');
  v_target_role text;
begin
  if not public.is_site_admin() then
    raise exception 'Yetkisiz işlem';
  end if;

  if p_role is null or p_role not in ('member','moderator','admin','super_admin') then
    raise exception 'Geçersiz rol';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Kendi hesabınızın rolünü bu ekrandan değiştiremezsiniz';
  end if;

  select coalesce(u.raw_app_meta_data->>'role', 'member')
    into v_target_role
    from auth.users u
   where u.id = p_user_id;

  if not found then
    raise exception 'Üye bulunamadı';
  end if;

  if v_caller_role <> 'super_admin'
     and (v_target_role in ('admin','super_admin')
          or p_role in ('admin','super_admin')) then
    raise exception 'Admin hesaplarının ve admin yetkilerinin yönetimi yalnızca Süper Admin tarafından yapılabilir';
  end if;

  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
                              || jsonb_build_object('role', p_role),
         updated_at = now()
   where id = p_user_id;
end;
$$;

create or replace function public.admin_set_member_ban(p_user_id uuid, p_banned boolean)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_caller_role text := coalesce(auth.jwt()->'app_metadata'->>'role', '');
  v_target_role text;
begin
  if not public.is_site_admin() then
    raise exception 'Yetkisiz işlem';
  end if;

  if p_banned is null then
    raise exception 'Engelleme durumu belirtilmelidir';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Kendi hesabınızı engelleyemezsiniz';
  end if;

  select coalesce(u.raw_app_meta_data->>'role', 'member')
    into v_target_role
    from auth.users u
   where u.id = p_user_id;

  if not found then
    raise exception 'Üye bulunamadı';
  end if;

  if v_caller_role <> 'super_admin'
     and v_target_role in ('admin','super_admin') then
    raise exception 'Admin hesaplarının erişim durumu yalnızca Süper Admin tarafından değiştirilebilir';
  end if;

  update auth.users
     set banned_until = case
       when p_banned then now() + interval '100 years'
       else null
     end,
     updated_at = now()
   where id = p_user_id;
end;
$$;

revoke all on function public.admin_set_member_role(uuid,text) from public, anon;
revoke all on function public.admin_set_member_ban(uuid,boolean) from public, anon;
grant execute on function public.admin_set_member_role(uuid,text) to authenticated;
grant execute on function public.admin_set_member_ban(uuid,boolean) to authenticated;
