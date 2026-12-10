-- Şirket Büyüme: Finansal Geçmiş için özel Supabase Storage
-- Bu dosyayı finsozluk projesinin SQL Editor bölümünde bir kez çalıştırın.
insert into storage.buckets (id, name, public)
values ('financial-history-private', 'financial-history-private', false)
on conflict (id) do update set public = false;

drop policy if exists "Authenticated members can read financial history" on storage.objects;
create policy "Authenticated members can read financial history"
on storage.objects
for select
to authenticated
using (bucket_id = 'financial-history-private');
