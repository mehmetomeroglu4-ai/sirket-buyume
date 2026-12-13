-- Banner görselleri için Supabase Storage alanı
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-banners', 'site-banners', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view site banner files" on storage.objects;
create policy "Public can view site banner files"
on storage.objects for select to anon, authenticated
using (bucket_id = 'site-banners');

drop policy if exists "Admins upload site banner files" on storage.objects;
create policy "Admins upload site banner files"
on storage.objects for insert to authenticated
with check (bucket_id = 'site-banners' and public.is_site_admin());

drop policy if exists "Admins update site banner files" on storage.objects;
create policy "Admins update site banner files"
on storage.objects for update to authenticated
using (bucket_id = 'site-banners' and public.is_site_admin())
with check (bucket_id = 'site-banners' and public.is_site_admin());

drop policy if exists "Admins delete site banner files" on storage.objects;
create policy "Admins delete site banner files"
on storage.objects for delete to authenticated
using (bucket_id = 'site-banners' and public.is_site_admin());
